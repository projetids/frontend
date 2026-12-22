import { useCallback, useEffect, useRef, useState } from "react"
import {
  DownloadIcon,
  Loader2Icon,
  PencilLineIcon,
  PlusIcon,
  StoreIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react"
import { toast } from "sonner"
import {
  AtomBadge,
  AtomButton,
  AtomInput,
  AtomLabel,
  AtomTextarea,
} from "@/components/atoms"
import {
  EMPTY_POINT_OF_SALE_FORM,
  MConfirmDialog,
  MPointOfSaleDetails,
  MPointOfSaleForm,
  MPagination,
  MSearchBar,
  type MPointOfSaleFormValues,
} from "@/components/molecules"
import {
  DEFAULT_DATE_SORT,
  MDateSortSelect,
  type DateSortOrder,
} from "@/components/molecules/m-date-sort"
import { OExcelImportDialog, OPointOfSalesTable } from "@/components/organisms"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/context/auth-context"
import { usePermissions } from "@/context/permissions-context"
import { hasFormErrors, useFormValidation } from "@/hooks/use-form-validation"
import { ApiError } from "@/lib/api-client"
import { POINT_OF_SALE_CURRENCY_OPTIONS, setCurrencyCode } from "@/lib/currency"
import { requiredRule } from "@/lib/validation"
import * as pointOfSaleService from "@/services/point-of-sale.service"
import type {
  ApiPointOfSale,
  CreatePointOfSalePayload,
  PointOfSaleCurrency,
  UpdatePointOfSaleSettingsPayload,
} from "@/types/api"

// Gestion des points de vente (module API /point-of-sales) : liste paginée et
// recherchable, création et modification dans une modal, suppression confirmée.
// Import/export Excel. Les admins sont limités aux points de vente attribués ;
// le superadmin voit tout et peut créer/importer.

const PAGE_SIZE = 10
const FORM_ID = "point-of-sale-form"

const RULES = {
  point_of_sale_name: requiredRule("Le nom est requis."),
}

export function PointOfSalesPage() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const isSuperadmin = user?.role === "superadmin"
  const canDelete = hasPermission("A08")
  const canImport = hasPermission("A33")

  const [pointsOfSale, setPointsOfSale] = useState<ApiPointOfSale[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  // Tri par date de création côté serveur (DESC = plus récent d'abord).
  const [dateSort, setDateSort] = useState<DateSortOrder>(DEFAULT_DATE_SORT)

  function changeDateSort(order: DateSortOrder) {
    setDateSort(order)
    setPage(1)
  }
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ApiPointOfSale | null>(null)
  const form = useFormValidation<MPointOfSaleFormValues>({
    initialValues: EMPTY_POINT_OF_SALE_FORM,
    rules: RULES,
  })
  const [saving, setSaving] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const detailRequestRef = useRef(0)

  const [viewing, setViewing] = useState<ApiPointOfSale | null>(null)

  // En-tête du ticket de caisse (téléphone, NIF, STAT, pied de page, logo).
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsPos, setSettingsPos] = useState<ApiPointOfSale | null>(null)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsForm, setSettingsForm] = useState({
    currency_code: "MGA" as PointOfSaleCurrency,
    phone: "",
    nif: "",
    stat: "",
    ticket_footer: "",
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const settingsRequestRef = useRef(0)

  useEffect(
    () => () => {
      if (logoUrl) URL.revokeObjectURL(logoUrl)
    },
    [logoUrl]
  )

  const [toDelete, setToDelete] = useState<ApiPointOfSale | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Import Excel
  const [importOpen, setImportOpen] = useState(false)

  // Recherche différée
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const response = await pointOfSaleService.listPointOfSales({
          page,
          limit: PAGE_SIZE,
          sort_by: "created_at",
          sort_order: dateSort,
          search: appliedSearch || undefined,
        })
        if (cancelled) return
        setPointsOfSale(response.pointsOfSale)
        setTotal(response.meta.total)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setPointsOfSale([])
        setTotal(0)
        setError(
          err instanceof ApiError
            ? err.details || err.message
            : "Impossible de charger les points de vente."
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [page, dateSort, appliedSearch, reloadKey])

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1)
  }, [])

  function openCreate() {
    detailRequestRef.current += 1
    setFormLoading(false)
    setEditing(null)
    form.reset(EMPTY_POINT_OF_SALE_FORM)
    setFormOpen(true)
  }

  async function openEdit(pos: ApiPointOfSale) {
    const requestId = ++detailRequestRef.current
    setEditing(pos)
    form.reset({
      point_of_sale_code: pos.point_of_sale_code,
      point_of_sale_name: pos.name,
      address: pos.address ?? "",
      description: pos.description ?? "",
    })
    setFormOpen(true)
    setFormLoading(true)

    try {
      const { pointOfSale: fresh } = await pointOfSaleService.getPointOfSale(
        pos.id
      )
      if (requestId !== detailRequestRef.current) return
      setEditing(fresh)
      form.reset({
        point_of_sale_code: fresh.point_of_sale_code,
        point_of_sale_name: fresh.name,
        address: fresh.address ?? "",
        description: fresh.description ?? "",
      })
    } catch (err) {
      if (requestId !== detailRequestRef.current) return
      toast.error("Chargement impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Impossible de récupérer la fiche du point de vente.",
      })
    } finally {
      if (requestId === detailRequestRef.current) setFormLoading(false)
    }
  }

  function openViewDetails(pos: ApiPointOfSale) {
    setViewing(pos)
  }

  function openSettings(pos: ApiPointOfSale) {
    const requestId = ++settingsRequestRef.current
    setViewing(null)
    setSettingsPos(pos)
    setSettingsForm({
      currency_code: pos.currency_code ?? "MGA",
      phone: pos.phone ?? "",
      nif: pos.nif ?? "",
      stat: pos.stat ?? "",
      ticket_footer: pos.ticket_footer ?? "",
    })
    setLogoFile(null)
    setLogoUrl(null)
    setSettingsOpen(true)
    setSettingsLoading(true)

    // Le détail GET /point-of-sales/:id porte les réglages ; le logo est une
    // image brute servie par GET /:id/settings/logo (404 si absent).
    void (async () => {
      try {
        const [{ pointOfSale: fresh }, logo] = await Promise.all([
          pointOfSaleService.getPointOfSale(pos.id),
          pointOfSaleService.getPointOfSaleTicketLogo(pos.id),
        ])
        if (requestId !== settingsRequestRef.current) return
        setSettingsPos(fresh)
        setSettingsForm({
          currency_code: fresh.currency_code ?? "MGA",
          phone: fresh.phone ?? "",
          nif: fresh.nif ?? "",
          stat: fresh.stat ?? "",
          ticket_footer: fresh.ticket_footer ?? "",
        })
        if (logo) setLogoUrl(URL.createObjectURL(logo))
      } catch (err) {
        if (requestId !== settingsRequestRef.current) return
        toast.error("Réglages indisponibles", {
          description:
            err instanceof ApiError
              ? err.details || err.message
              : "Impossible de charger les réglages du ticket.",
        })
      } finally {
        if (requestId === settingsRequestRef.current) setSettingsLoading(false)
      }
    })()
  }

  function closeSettings() {
    settingsRequestRef.current += 1
    setSettingsLoading(false)
    setSettingsSaving(false)
    setSettingsOpen(false)
    setSettingsPos(null)
    setLogoFile(null)
    setLogoUrl(null)
  }

  async function handleSaveSettings() {
    if (!settingsPos) return
    if (settingsForm.phone && !/^[0-9 +()./-]*$/.test(settingsForm.phone)) {
      toast.error("Téléphone invalide", {
        description: "Chiffres, espaces et + ( ) . - / uniquement.",
      })
      return
    }
    const payload: UpdatePointOfSaleSettingsPayload = {
      currency_code: settingsForm.currency_code,
      phone: settingsForm.phone.trim() || null,
      nif: settingsForm.nif.trim() || null,
      stat: settingsForm.stat.trim() || null,
      ticket_footer: settingsForm.ticket_footer.trim() || null,
    }
    setSettingsSaving(true)
    try {
      const { envelope } = await pointOfSaleService.updatePointOfSaleSettings(
        settingsPos.id,
        payload
      )
      if (user?.point_of_sale_id === settingsPos.id) {
        setCurrencyCode(settingsForm.currency_code)
      }
      if (logoFile) {
        await pointOfSaleService.uploadPointOfSaleTicketLogo(
          settingsPos.id,
          logoFile
        )
      }
      toast.success(
        envelope.message || "Réglages du point de vente enregistrés"
      )
      closeSettings()
      reload()
    } catch (err) {
      toast.error("Enregistrement impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    } finally {
      setSettingsSaving(false)
    }
  }

  async function handleRemoveLogo() {
    if (!settingsPos) return
    setSettingsSaving(true)
    try {
      await pointOfSaleService.deletePointOfSaleTicketLogo(settingsPos.id)
      setLogoUrl(null)
      setLogoFile(null)
      toast.success("Logo du ticket retiré")
      reload()
    } catch (err) {
      toast.error("Suppression du logo impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    } finally {
      setSettingsSaving(false)
    }
  }

  function closeForm() {
    detailRequestRef.current += 1
    setFormLoading(false)
    setFormOpen(false)
    setEditing(null)
    form.reset(EMPTY_POINT_OF_SALE_FORM)
  }

  async function handleSubmit() {
    const nextErrors = form.validate()
    if (hasFormErrors(nextErrors)) {
      toast.error("Formulaire incomplet", {
        description: "Corrigez les champs signalés en rouge.",
      })
      return
    }

    const values = form.values
    const payload: CreatePointOfSalePayload = {
      point_of_sale_name: values.point_of_sale_name.trim(),
      point_of_sale_code: values.point_of_sale_code.trim() || undefined,
      address: values.address.trim() || null,
      description: values.description.trim() || null,
    }

    setSaving(true)
    try {
      const { envelope } = editing
        ? await pointOfSaleService.updatePointOfSale(editing.id, payload)
        : await pointOfSaleService.createPointOfSale(payload)
      toast.success(envelope.message)
      closeForm()
      if (!editing) setPage(1)
      reload()
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        toast.error("Enregistrement refusé", {
          description:
            "Le code du point de vente est déjà utilisé. Choisissez un autre code.",
        })
      } else {
        toast.error(
          editing ? "Modification impossible" : "Création impossible",
          {
            description:
              err instanceof ApiError
                ? err.details || err.message
                : "Erreur inattendue",
          }
        )
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      const { envelope } = await pointOfSaleService.deletePointOfSale(
        toDelete.id
      )
      toast.success(envelope.message)
      setToDelete(null)
      if (pointsOfSale.length === 1 && page > 1) setPage(page - 1)
      else reload()
    } catch (err) {
      toast.error("Suppression impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    } finally {
      setDeleting(false)
    }
  }

  async function handleExport() {
    try {
      const blob = await pointOfSaleService.exportPointOfSales()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "points-de-vente.xlsx"
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error("Export impossible", {
        description: err instanceof Error ? err.message : "Erreur inattendue",
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <MConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null)
        }}
        title={`Supprimer ${toDelete?.name ?? "ce point de vente"} ?`}
        description="Le point de vente sera supprimé définitivement. S'il est référencé par des utilisateurs, dépôts, articles, clients ou fournisseurs, la suppression est refusée."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => void handleDelete()}
      />

      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Points de vente
        </h1>
      </header>

      {/* Import Excel */}
      <OExcelImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importer des points de vente (Excel)"
        description="Fichier .xls/.xlsx, ligne 1 = en-têtes. Colonnes : point_of_sale_name (requis), point_of_sale_code, address, description."
        entityLabel="point(s) de vente"
        onImport={pointOfSaleService.importPointOfSales}
        onImported={reload}
      />

      {/* Création / modification */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open && !saving) closeForm()
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {editing ? (
                <PencilLineIcon className="size-5" />
              ) : (
                <PlusIcon className="size-5" />
              )}
            </div>
            <div className="grid gap-1">
              <DialogTitle>
                {editing
                  ? "Modifier le point de vente"
                  : "Nouveau point de vente"}
              </DialogTitle>
              <DialogDescription>
                {editing
                  ? `Mettez à jour les informations de ${editing.name}.`
                  : "Renseignez le lieu commercial à ajouter au référentiel."}
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            {formLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement du point de vente…
              </div>
            ) : (
              <MPointOfSaleForm
                formId={FORM_ID}
                showActions={false}
                values={form.values}
                errors={form.errors}
                submitting={saving}
                submitLabel={editing ? "Enregistrer" : "Créer"}
                onChange={form.setValues}
                onSubmit={() => void handleSubmit()}
                onCancel={closeForm}
              />
            )}
          </DialogBody>
          <DialogFooter>
            <AtomButton variant="outline" onClick={closeForm} disabled={saving}>
              Annuler
            </AtomButton>
            <AtomButton
              type="submit"
              form={FORM_ID}
              disabled={saving || formLoading}
            >
              {saving
                ? "Enregistrement…"
                : editing
                  ? "Enregistrer les modifications"
                  : "Créer le point de vente"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Consultation */}
      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <StoreIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Détails du point de vente</DialogTitle>
              <DialogDescription>
                Fiche complète : identification, localisation et traçabilité.
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            {viewing ? <MPointOfSaleDetails pointOfSale={viewing} /> : null}
          </DialogBody>
          <DialogFooter>
            <AtomButton variant="outline" onClick={() => setViewing(null)}>
              Fermer
            </AtomButton>
            {viewing ? (
              <AtomButton
                variant="outline"
                iconLeft={StoreIcon}
                onClick={() => openSettings(viewing)}
              >
                Réglages
              </AtomButton>
            ) : null}
            {viewing ? (
              <AtomButton
                iconLeft={PencilLineIcon}
                onClick={() => {
                  const pos = viewing
                  setViewing(null)
                  void openEdit(pos)
                }}
              >
                Modifier
              </AtomButton>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Réglages de l'en-tête du ticket de caisse */}
      <Dialog
        open={settingsOpen}
        onOpenChange={(open) => {
          if (!open && !settingsSaving) closeSettings()
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <StoreIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Réglages du point de vente</DialogTitle>
              <DialogDescription>
                {settingsPos?.name ?? "Point de vente"} · devise et en-tête du
                ticket PDF 80 mm.
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody className="grid gap-4">
            {settingsLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement des réglages…
              </div>
            ) : (
              <>
                <div className="grid gap-2">
                  <AtomLabel htmlFor="ticket-pos-currency">Devise</AtomLabel>
                  <select
                    id="ticket-pos-currency"
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={settingsForm.currency_code}
                    onChange={(event) => {
                      const currency = POINT_OF_SALE_CURRENCY_OPTIONS.find(
                        (option) => option.value === event.target.value
                      )?.value
                      if (!currency) return
                      setSettingsForm((prev) => ({
                        ...prev,
                        currency_code: currency,
                      }))
                    }}
                  >
                    {POINT_OF_SALE_CURRENCY_OPTIONS.map((currency) => (
                      <option key={currency.value} value={currency.value}>
                        {currency.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <AtomLabel htmlFor="ticket-pos-phone">
                    Téléphone (30 caractères max)
                  </AtomLabel>
                  <AtomInput
                    id="ticket-pos-phone"
                    maxLength={30}
                    value={settingsForm.phone}
                    placeholder="034 00 000 00"
                    onChange={(event) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        phone: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <AtomLabel htmlFor="ticket-pos-nif">NIF (50 max)</AtomLabel>
                    <AtomInput
                      id="ticket-pos-nif"
                      maxLength={50}
                      value={settingsForm.nif}
                      placeholder="4001234567"
                      onChange={(event) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          nif: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <AtomLabel htmlFor="ticket-pos-stat">
                      STAT (50 max)
                    </AtomLabel>
                    <AtomInput
                      id="ticket-pos-stat"
                      maxLength={50}
                      value={settingsForm.stat}
                      placeholder="47111 11 2020 0 01234"
                      onChange={(event) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          stat: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <AtomLabel htmlFor="ticket-pos-footer">
                    Message de pied (500 caractères max)
                  </AtomLabel>
                  <AtomTextarea
                    id="ticket-pos-footer"
                    rows={3}
                    maxLength={500}
                    value={settingsForm.ticket_footer}
                    placeholder="Merci de votre visite"
                    onChange={(event) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        ticket_footer: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <AtomLabel htmlFor="ticket-pos-logo">
                    Logo du ticket (PNG/JPEG, 300 Ko max)
                  </AtomLabel>
                  <input
                    id="ticket-pos-logo"
                    type="file"
                    accept="image/png,image/jpeg"
                    className="text-sm"
                    onChange={(event) =>
                      setLogoFile(event.target.files?.[0] ?? null)
                    }
                  />
                  {logoUrl ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={logoUrl}
                        alt="Logo actuel du ticket"
                        className="h-16 max-w-40 rounded border object-contain p-1"
                      />
                      <AtomButton
                        size="sm"
                        variant="outline"
                        iconLeft={Trash2Icon}
                        disabled={settingsSaving}
                        onClick={() => void handleRemoveLogo()}
                      >
                        Retirer le logo
                      </AtomButton>
                    </div>
                  ) : null}
                  {!logoUrl && logoFile ? (
                    <p className="text-xs text-muted-foreground">
                      Nouveau logo : {logoFile.name} (enregistré avec les
                      réglages).
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={closeSettings}
              disabled={settingsSaving}
            >
              Annuler
            </AtomButton>
            <AtomButton
              onClick={() => void handleSaveSettings()}
              disabled={settingsLoading || settingsSaving}
            >
              {settingsSaving ? "Enregistrement…" : "Enregistrer les réglages"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Catalogue des points de vente</CardTitle>
          <CardAction>
            <div className="flex gap-2">
              {isSuperadmin && canImport ? (
                <AtomButton
                  iconLeft={UploadIcon}
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                  disabled={saving || deleting}
                >
                  Importer Excel
                </AtomButton>
              ) : null}
              <AtomButton
                iconLeft={DownloadIcon}
                variant="outline"
                onClick={() => void handleExport()}
                disabled={saving || deleting}
              >
                Exporter Excel
              </AtomButton>
              {/* Un admin a un et un seul point de vente : création réservée au superadmin. */}
              {isSuperadmin ? (
                <AtomButton
                  iconLeft={PlusIcon}
                  onClick={openCreate}
                  disabled={saving || deleting}
                >
                  Nouveau point de vente
                </AtomButton>
              ) : null}
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <MSearchBar
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un point de vente…"
              aria-label="Rechercher un point de vente"
              className="sm:max-w-xs"
            />
            <MDateSortSelect value={dateSort} onChange={changeDateSort} />
            <AtomBadge variant="secondary">
              {total} point{total > 1 ? "s" : ""} de vente
            </AtomBadge>
          </div>

          <OPointOfSalesTable
            pointsOfSale={pointsOfSale}
            loading={loading}
            error={error}
            disabled={deleting || saving}
            canDelete={canDelete}
            onEdit={(pos) => void openEdit(pos)}
            onDelete={setToDelete}
            onViewDetails={openViewDetails}
            onRetry={reload}
          />

          <MPagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            disabled={loading || deleting}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
    </div>
  )
}
