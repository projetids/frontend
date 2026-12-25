import { useCallback, useEffect, useState } from "react"
import {
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MConfirmDialog } from "@/components/molecules"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api-client"
import { roleLabel, statusLabel } from "@/lib/roles"
import { listPointOfSaleOptions } from "@/services/point-of-sale.service"
import * as authService from "@/services/auth.service"
import * as depotService from "@/services/depot.service"
import type { ApiDepotOption, ApiUser } from "@/types/api"

const SORT_OPTIONS = [
  { value: "created_at", label: "Date de création" },
  { value: "user_name", label: "Nom" },
  { value: "user_mail", label: "E-mail" },
  { value: "role", label: "Rôle" },
] as const

const STATUS_FILTERS = [
  { value: "all", label: "Tous les statuts" },
  { value: "pending", label: "En attente" },
  { value: "active", label: "Actifs" },
  { value: "rejected", label: "Rejetés" },
] as const

type Confirmation = {
  action: "validate" | "reactivate"
  account: ApiUser
}

export function UsersPage({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth()
  const isSuperadmin = user?.role === "superadmin"
  const canManageAccount = (account: ApiUser) =>
    isSuperadmin ? account.role === "admin" : account.role === "cashier"

  const [users, setUsers] = useState<ApiUser[]>([])
  const [pointOfSaleNames, setPointOfSaleNames] = useState<
    Record<string, string>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sortBy, setSortBy] =
    useState<(typeof SORT_OPTIONS)[number]["value"]>("created_at")
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [reloadKey, setReloadKey] = useState(0)
  const [depotOptions, setDepotOptions] = useState<ApiDepotOption[]>([])
  const [editing, setEditing] = useState<ApiUser | null>(null)
  const [editForm, setEditForm] = useState({
    name: "",
    mail: "",
    phone: "",
    depotId: "",
  })
  const [editSaving, setEditSaving] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(handle)
  }, [search])

  useEffect(() => {
    let cancelled = false
    const loadPointOfSaleNames =
      user?.role === "superadmin"
        ? listPointOfSaleOptions().then(({ options }) => options)
        : user?.role === "admin"
          ? authService
              .getCashierPointOfSales()
              .then(({ pointsOfSale }) => pointsOfSale)
          : Promise.resolve([])

    void loadPointOfSaleNames
      .then((options) => {
        if (!cancelled) {
          setPointOfSaleNames(
            Object.fromEntries(
              options.map((pointOfSale) => [pointOfSale.id, pointOfSale.name])
            )
          )
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [user?.role])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const query = {
          page,
          limit,
          sort_by: sortBy,
          sort_order: sortOrder,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        }
        const { users: list, envelope } = isSuperadmin
          ? await authService.getAdmins({
              ...query,
              sort_by: sortBy === "role" ? "user_name" : sortBy,
              status: statusFilter === "all" ? undefined : statusFilter,
            })
          : await authService.getUsers(query)
        if (cancelled) return
        const filtered =
          isSuperadmin || statusFilter === "all"
            ? list
            : list.filter((u) => u.user_status === statusFilter)
        setUsers(filtered)
        setTotal(envelope.meta?.total ?? list.length)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.details || err.message
            : "Impossible de charger les utilisateurs."
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [
    isSuperadmin,
    page,
    limit,
    debouncedSearch,
    sortBy,
    sortOrder,
    statusFilter,
    reloadKey,
  ])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  async function handleConfirm() {
    if (!confirmation) return
    const { action, account } = confirmation
    try {
      const response =
        action === "validate"
          ? isSuperadmin
            ? await authService.validateAdmin(account.user_id)
            : await authService.validateCaisier(account.user_id)
          : isSuperadmin
            ? await authService.reactivateAdmin(account.user_id)
            : await authService.reactivateCaisier(account.user_id)
      toast.success(response.envelope.message)
      setConfirmation(null)
      reload()
    } catch (err) {
      toast.error("Action impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    }
  }

  useEffect(() => {
    let active = true
    depotService
      .listDepotOptions()
      .then(({ options }) => {
        if (active) setDepotOptions(options)
      })
      .catch(() => {
        if (active) setDepotOptions([])
      })
    return () => {
      active = false
    }
  }, [])

  function openEdit(account: ApiUser) {
    setEditForm({
      name: account.user_name,
      mail: account.user_mail,
      phone: account.user_phone ?? "",
      depotId: account.depot_id ?? "",
    })
    setEditing(account)
  }

  async function saveEdit() {
    if (!editing) return
    const name = editForm.name.trim()
    const mail = editForm.mail.trim()
    if (!name || !mail) {
      toast.error("Nom et e-mail sont requis")
      return
    }
    setEditSaving(true)
    try {
      await authService.updateCashier(editing.user_id, {
        user_name: name,
        user_mail: mail.toLowerCase(),
        user_phone: editForm.phone.trim() || null,
        ...(editForm.depotId ? { depot_id: editForm.depotId } : {}),
      })
      toast.success("Caissier modifié")
      setEditing(null)
      setReloadKey((key) => key + 1)
    } catch (err) {
      toast.error("Modification impossible", {
        description: err instanceof ApiError ? err.message : undefined,
      })
    } finally {
      setEditSaving(false)
    }
  }

  async function handleReject(account: ApiUser) {
    try {
      const response = isSuperadmin
        ? await authService.rejectAdmin(account.user_id)
        : await authService.rejectCaisier(account.user_id)
      toast.success(response.envelope.message)
      reload()
    } catch (err) {
      toast.error("Rejet impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !editSaving) setEditing(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifier le caissier</DialogTitle>
            <DialogDescription>
              Le dépôt affecté est celui utilisé à la prochaine ouverture de caisse.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-4">
            <div className="grid gap-1.5">
              <label htmlFor="editCashierName" className="text-sm font-medium">Nom</label>
              <Input id="editCashierName" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="editCashierMail" className="text-sm font-medium">E-mail</label>
              <Input id="editCashierMail" type="email" value={editForm.mail} onChange={(e) => setEditForm({ ...editForm, mail: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="editCashierPhone" className="text-sm font-medium">Téléphone</label>
              <Input id="editCashierPhone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="editCashierDepot" className="text-sm font-medium">Dépôt</label>
              <Select value={editForm.depotId} onValueChange={(value) => setEditForm({ ...editForm, depotId: value })}>
                <SelectTrigger id="editCashierDepot">
                  <SelectValue placeholder="Choisir un dépôt" />
                </SelectTrigger>
                <SelectContent>
                  {depotOptions
                    .filter((depot) => depot.point_of_sale_id === editing?.point_of_sale_id)
                    .map((depot) => (
                      <SelectItem key={depot.depot_id} value={depot.depot_id}>
                        {depot.depot_name} ({depot.depot_code})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </DialogBody>
          <DialogFooter>
            <AtomButton variant="outline" onClick={() => setEditing(null)} disabled={editSaving}>
              Annuler
            </AtomButton>
            <AtomButton onClick={() => void saveEdit()} disabled={editSaving}>
              {editSaving ? "Enregistrement…" : "Enregistrer"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MConfirmDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null)
        }}
        title={
          confirmation?.action === "validate"
            ? "Valider ce compte ?"
            : "Réactiver ce compte ?"
        }
        description={
          confirmation
            ? `${confirmation.account.user_name} (${confirmation.account.user_mail})`
            : ""
        }
        confirmLabel={
          confirmation?.action === "validate" ? "Valider" : "Réactiver"
        }
        onConfirm={() => void handleConfirm()}
      />

      {!embedded ? (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Utilisateurs
            </h1>
          </div>
        </header>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Filtres</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Rechercher (nom, e-mail, téléphone)…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortBy}
              onValueChange={(value) =>
                setSortBy(value as (typeof SORT_OPTIONS)[number]["value"])
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortOrder}
              onValueChange={(value) => setSortOrder(value as "ASC" | "DESC")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DESC">Décroissant</SelectItem>
                <SelectItem value="ASC">Croissant</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Liste des utilisateurs</CardTitle>
          <CardTitle className="text-sm font-normal text-muted-foreground">
            {total} compte{total > 1 ? "s" : ""} au total.
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement…</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun utilisateur.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Point de vente</TableHead>
                  <TableHead className="w-28 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((account) => (
                  <TableRow key={account.user_id}>
                    <TableCell className="font-medium">
                      {account.user_name}
                    </TableCell>
                    <TableCell>{account.user_mail}</TableCell>
                    <TableCell>
                      <AtomBadge variant="secondary">
                        {roleLabel(account.role)}
                      </AtomBadge>
                    </TableCell>
                    <TableCell>
                      {account.user_status ? (
                        <AtomBadge
                          variant={
                            account.user_status === "active"
                              ? "secondary"
                              : account.user_status === "pending"
                                ? "outline"
                                : "destructive"
                          }
                        >
                          {statusLabel(account.user_status)}
                        </AtomBadge>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {account.point_of_sale?.name ??
                        (account.point_of_sale_id
                          ? (pointOfSaleNames[account.point_of_sale_id] ??
                            account.point_of_sale_id)
                          : "-")}
                    </TableCell>
                    <TableCell>
                      {canManageAccount(account) ? (
                        <div className="flex items-center justify-end gap-1">
                          {account.role === "cashier" ? (
                            <IconAction
                              label="Modifier le caissier"
                              icon={PencilIcon}
                              onClick={() => openEdit(account)}
                            />
                          ) : null}
                          {account.user_status === "pending" ? (
                            <IconAction
                              label="Valider le compte"
                              icon={CheckIcon}
                              onClick={() =>
                                setConfirmation({ action: "validate", account })
                              }
                            />
                          ) : null}
                          {account.user_status === "rejected" ? (
                            <IconAction
                              label="Réactiver le compte"
                              icon={RotateCcwIcon}
                              onClick={() =>
                                setConfirmation({ action: "reactivate", account })
                              }
                            />
                          ) : (
                            <IconAction
                              label="Rejeter le compte"
                              icon={XIcon}
                              destructive
                              onClick={() => void handleReject(account)}
                            />
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loading && !error && users.length > 0 ? (
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Page {page} / {totalPages}
              </span>
              <div className="flex gap-2">
                <AtomButton
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Précédent
                </AtomButton>
                <AtomButton
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Suivant
                </AtomButton>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}/** Bouton d'action en icône, avec infobulle (libellé complet au survol et au focus). */
function IconAction({
  label,
  icon: Icon,
  onClick,
  destructive = false,
}: {
  label: string
  icon: LucideIcon
  onClick: () => void
  destructive?: boolean
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <AtomButton
              size="icon-sm"
              variant="ghost"
              aria-label={label}
              className={destructive ? "text-destructive" : undefined}
              onClick={onClick}
            >
              <Icon />
              <span className="sr-only">{label}</span>
            </AtomButton>
          </span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
