import { useCallback, useEffect, useMemo, useState } from "react"
import { useLocation, useSearchParams } from "react-router-dom"
import {
  BanIcon,
  ClipboardListIcon,
  FileTextIcon,
  Loader2Icon,
  PlusIcon,
  PrinterIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TruckIcon,
  WalletIcon,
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
  MDatePicker,
  MField,
  MPagination,
  MSelectField,
  MVenteDocumentDetails,
} from "@/components/molecules"
import {
  DEFAULT_DATE_SORT,
  MDateSortSelect,
  type DateSortOrder,
} from "@/components/molecules/m-date-sort"
import {
  OAdminSalesTable,
  OCommandesVenteTable,
  OFacturesVenteTable,
  OLivraisonsVenteTable,
  OVentesComptantTable,
  OVentesReportCaissiers,
  OVentesReportPeriodes,
  OVentesReportTable,
} from "@/components/organisms"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/context/auth-context"
import { usePermissions } from "@/context/permissions-context"
import { hasFormErrors, useFormValidation } from "@/hooks/use-form-validation"
import { ApiError } from "@/lib/api-client"
import { normalizeDecimal } from "@/lib/articles"
import {
  bonLivraisonStatusLabel,
  clientVenteLabel,
  commandeVenteLabel,
  commandeVenteStatusLabel,
  depotVenteLabel,
  factureVenteSourceLabel,
  factureVenteStatusLabel,
  formatVenteDate,
  formatVenteDateTime,
  formatVenteMoney,
  formatVenteQuantity,
  mobileMoneyProviderLabel,
  modePaiementLabel,
  venteComptantStatusLabel,
  venteStatusBadgeVariant,
  VENTE_REPORT_GRANULARITE_LABELS,
  VENTE_REPORT_SOURCE_LABELS,
} from "@/lib/ventes"
import { useCurrencyUpdates } from "@/lib/currency"
import {
  decimalRule,
  maxLengthRule,
  requiredRule,
  UUID_REGEX,
  uuidRule,
} from "@/lib/validation"
import * as venteService from "@/services/vente.service"
import * as articleFamilyService from "@/services/article-family.service"
import * as articleService from "@/services/article.service"
import * as clientService from "@/services/client.service"
import * as depotService from "@/services/depot.service"
import * as pointOfSaleService from "@/services/point-of-sale.service"
import type {
  ApiArticleFamily,
  ApiArticleOption,
  ApiBonLivraison,
  ApiClientOptionVente,
  ApiCommandeVente,
  ApiDepotOption,
  ApiFactureVente,
  ApiFactureVenteSource,
  ApiMobileMoneyProvider,
  ApiModePaiement,
  ApiVenteComptant,
  ApiVenteReportRow,
  ApiVentesReportParCaissier,
  ApiVentesReportPeriodes,
  CreateBonLivraisonPayload,
  CreateCommandeVentePayload,
  CreateFactureVentePayload,
  CreateVenteComptantPayload,
  FacturePdfFormat,
  VenteReportGranularite,
  VenteReportSource,
  VentesComptantSortBy,
  VentesSortOrder,
} from "@/types/api"

const PAGE_SIZE = 10
const VENTES_COMPTANT_PAGE_SIZE = 14
const COMMANDE_FORM_ID = "vente-commande-form"
const LIVRAISON_FORM_ID = "vente-livraison-form"
const COMPTANT_FORM_ID = "vente-comptant-form"

type VentesTab =
  "commandes" | "livraisons" | "comptant" | "factures" | "rapports"

type VentesReportView = "all" | "article" | "famille"

function parseVentesTab(value: string | null): VentesTab {
  switch (value) {
    case "livraisons":
    case "comptant":
    case "factures":
    case "rapports":
      return value
    default:
      return "commandes"
  }
}

function parseVentesReportView(value: string | null): VentesReportView {
  if (value === "article" || value === "famille") return value
  return "all"
}

function parseVentesPath(pathname: string): VentesTab | null {
  switch (pathname) {
    case "/ventes/commandes":
      return "commandes"
    case "/ventes/livraisons":
      return "livraisons"
    case "/ventes/factures":
      return "factures"
    case "/ventes/rapports":
    case "/ventes/ca-par-famille":
    case "/ventes/ca-par-article":
      return "rapports"
    default:
      return null
  }
}

function parseVentesReportPath(pathname: string): VentesReportView | null {
  if (pathname === "/ventes/ca-par-article") return "article"
  if (pathname === "/ventes/ca-par-famille") return "famille"
  if (pathname === "/ventes/rapports") return "all"
  return null
}

/** Valeur sentinelle des selects optionnels (MSelectField n'accepte pas ""). */
const NONE_OPTION = "__none__"

/** Convertit une date de filtre (`YYYY-MM-DD`) en début de journée ISO. */
function startOfDayIso(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** Convertit une date de filtre (`YYYY-MM-DD`) en fin de journée ISO. */
function endOfDayIso(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T23:59:59.999`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** Quantité strictement positive (virgule ou point décimal). */
function positiveQuantityRule(
  message = "Quantité strictement positive requise (ex. 1 ou 2.5)."
): (value: unknown) => string | null {
  return (value) => {
    const text = typeof value === "string" ? value.trim().replace(",", ".") : ""
    if (!text) return "Ce champ est requis."
    const parsed = Number(text)
    return Number.isFinite(parsed) && parsed > 0 ? null : message
  }
}

// ============================================================================
// Formulaire : Nouvelle commande de vente
// ============================================================================

type CommandeVenteFormValues = {
  client_id: string
  point_of_sale_id: string
  notes: string
  article_id: string
  qty_ordered: string
  unit_price_ht: string
}

type CommandeVenteFormErrors = Partial<
  Record<keyof CommandeVenteFormValues, string>
>

function createEmptyCommandeVenteForm(): CommandeVenteFormValues {
  return {
    client_id: "",
    point_of_sale_id: "",
    notes: "",
    article_id: "",
    qty_ordered: "",
    unit_price_ht: "",
  }
}

function CommandeVenteForm({
  formId,
  showActions = true,
  values,
  errors,
  clients,
  articles,
  isSuperadmin,
  submitting,
  onChange,
  onSubmit,
  onCancel,
}: {
  formId: string
  showActions?: boolean
  values: CommandeVenteFormValues
  errors: CommandeVenteFormErrors
  clients: ApiClientOptionVente[]
  articles: { article_id: string; article_name: string; article_code: string }[]
  isSuperadmin?: boolean
  submitting: boolean
  onChange: (patch: Partial<CommandeVenteFormValues>) => void
  onSubmit: () => void
  onCancel: () => void
}) {
  const disabled = submitting
  const clientOptions = [
    { value: NONE_OPTION, label: "Aucun client" },
    ...clients.map((c) => ({
      value: c.client_id,
      label: `${c.client_name} · ${c.client_telephone ?? ""}`,
    })),
  ]
  const articleOptions = articles.map((a) => ({
    value: a.article_id,
    label: `${a.article_name} · ${a.article_code}`,
  }))

  return (
    <form
      id={formId}
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <section className="grid gap-4">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-sm font-medium">Nouvelle commande de vente</h4>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <MSelectField
            label="Client"
            value={values.client_id || NONE_OPTION}
            onValueChange={(value) =>
              onChange({ client_id: value === NONE_OPTION ? "" : value })
            }
            options={clientOptions}
            error={errors.client_id}
            disabled={disabled}
            searchPlaceholder="Rechercher un client…"
          />
          {isSuperadmin ? (
            <MField
              label="Point de vente (UUID)"
              value={values.point_of_sale_id}
              error={errors.point_of_sale_id}
              placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(event) =>
                onChange({ point_of_sale_id: event.target.value.trim() })
              }
              autoComplete="off"
              disabled={disabled}
              required
            />
          ) : null}
          <MSelectField
            label="Article"
            value={values.article_id}
            onValueChange={(value) => onChange({ article_id: value })}
            options={articleOptions}
            placeholder="Sélectionner un article…"
            error={errors.article_id}
            disabled={disabled}
            required
            searchPlaceholder="Rechercher un article…"
          />
          <MField
            label="Quantité commandée"
            value={values.qty_ordered}
            error={errors.qty_ordered}
            placeholder="0.000"
            inputMode="decimal"
            onChange={(event) => onChange({ qty_ordered: event.target.value })}
            autoComplete="off"
            disabled={disabled}
            required
          />
          <MField
            label="Prix unitaire HT"
            value={values.unit_price_ht}
            error={errors.unit_price_ht}
            placeholder="0"
            inputMode="decimal"
            onChange={(event) =>
              onChange({ unit_price_ht: event.target.value })
            }
            autoComplete="off"
            disabled={disabled}
          />
        </div>
        <div className="grid gap-1.5">
          <AtomLabel htmlFor="commandeVenteNotes">Notes</AtomLabel>
          <AtomTextarea
            id="commandeVenteNotes"
            rows={2}
            value={values.notes}
            placeholder="Instructions, conditions de livraison…"
            onChange={(event) => onChange({ notes: event.target.value })}
            disabled={disabled}
          />
          {errors.notes ? (
            <p className="text-xs text-destructive">{errors.notes}</p>
          ) : null}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2 pt-4">
        {showActions ? (
          <>
            <AtomButton
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={disabled}
            >
              Annuler
            </AtomButton>
            <AtomButton type="submit" disabled={disabled}>
              {submitting ? "Enregistrement…" : "Créer la commande"}
            </AtomButton>
          </>
        ) : null}
      </div>
    </form>
  )
}

// ============================================================================
// Formulaire : Nouveau bon de livraison
// ============================================================================

type BonLivraisonFormValues = {
  commande_id: string
  client_id: string
  depot_id: string
  point_of_sale_id: string
  notes: string
  article_id: string
  qty_delivered: string
  commande_ligne_id: string
  unit_price_ht: string
}

type BonLivraisonFormErrors = Partial<
  Record<keyof BonLivraisonFormValues, string>
>

function createEmptyBonLivraisonForm(): BonLivraisonFormValues {
  return {
    commande_id: "",
    client_id: "",
    depot_id: "",
    point_of_sale_id: "",
    notes: "",
    article_id: "",
    qty_delivered: "",
    commande_ligne_id: "",
    unit_price_ht: "",
  }
}

function BonLivraisonForm({
  formId,
  showActions = true,
  values,
  errors,
  clients,
  depots,
  articles,
  commandes,
  isSuperadmin,
  submitting,
  onChange,
  onSubmit,
  onCancel,
}: {
  formId: string
  showActions?: boolean
  values: BonLivraisonFormValues
  errors: BonLivraisonFormErrors
  clients: ApiClientOptionVente[]
  depots: ApiDepotOption[]
  articles: { article_id: string; article_name: string; article_code: string }[]
  commandes: ApiCommandeVente[]
  isSuperadmin?: boolean
  submitting: boolean
  onChange: (patch: Partial<BonLivraisonFormValues>) => void
  onSubmit: () => void
  onCancel: () => void
}) {
  const disabled = submitting
  const clientOptions = [
    { value: NONE_OPTION, label: "Aucun client" },
    ...clients.map((c) => ({
      value: c.client_id,
      label: `${c.client_name} · ${c.client_telephone ?? ""}`,
    })),
  ]
  const depotOptions = depots.map((d) => ({
    value: d.depot_id,
    label: `${d.depot_name} · ${d.depot_code}`,
  }))
  const articleOptions = articles.map((a) => ({
    value: a.article_id,
    label: `${a.article_name} · ${a.article_code}`,
  }))
  const commandeOptions = [
    { value: NONE_OPTION, label: "Aucune commande source" },
    ...commandes.map((c) => ({
      value: c.commande_id,
      label: `${c.commande_code} (${
        c.client_id
          ? clients.find((x) => x.client_id === c.client_id)?.client_name
          : "-"
      })`,
    })),
  ]

  return (
    <form
      id={formId}
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <section className="grid gap-4">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-sm font-medium">Nouveau bon de livraison</h4>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <MSelectField
            label="Commande source"
            value={values.commande_id || NONE_OPTION}
            onValueChange={(value) =>
              onChange({ commande_id: value === NONE_OPTION ? "" : value })
            }
            options={commandeOptions}
            description="Optionnel : rattache la livraison à une commande."
            error={errors.commande_id}
            disabled={disabled}
            searchPlaceholder="Rechercher une commande…"
          />
          <MSelectField
            label="Client"
            value={values.client_id || NONE_OPTION}
            onValueChange={(value) =>
              onChange({ client_id: value === NONE_OPTION ? "" : value })
            }
            options={clientOptions}
            description="Optionnel : laisse la livraison sans client identifié."
            error={errors.client_id}
            disabled={disabled}
            searchPlaceholder="Rechercher un client…"
          />
          <MSelectField
            label="Dépôt source"
            value={values.depot_id}
            onValueChange={(value) => onChange({ depot_id: value })}
            options={depotOptions}
            placeholder="Sélectionner un dépôt…"
            error={errors.depot_id}
            disabled={disabled}
            required
            searchPlaceholder="Rechercher un dépôt…"
          />
          {isSuperadmin ? (
            <MField
              label="Point de vente (UUID)"
              value={values.point_of_sale_id}
              error={errors.point_of_sale_id}
              placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(event) =>
                onChange({ point_of_sale_id: event.target.value.trim() })
              }
              autoComplete="off"
              disabled={disabled}
              required
            />
          ) : null}
          <MSelectField
            label="Article"
            value={values.article_id}
            onValueChange={(value) => onChange({ article_id: value })}
            options={articleOptions}
            placeholder="Sélectionner un article…"
            error={errors.article_id}
            disabled={disabled}
            required
            searchPlaceholder="Rechercher un article…"
          />
          <MField
            label="Quantité livrée"
            value={values.qty_delivered}
            error={errors.qty_delivered}
            placeholder="0.000"
            inputMode="decimal"
            onChange={(event) =>
              onChange({ qty_delivered: event.target.value })
            }
            autoComplete="off"
            disabled={disabled}
            required
          />
          <MField
            label="Prix unitaire HT"
            value={values.unit_price_ht}
            error={errors.unit_price_ht}
            placeholder="0"
            inputMode="decimal"
            onChange={(event) =>
              onChange({ unit_price_ht: event.target.value })
            }
            autoComplete="off"
            disabled={disabled}
          />
        </div>
        <div className="grid gap-1.5">
          <AtomLabel htmlFor="livraisonVenteNotes">Notes</AtomLabel>
          <AtomTextarea
            id="livraisonVenteNotes"
            rows={2}
            value={values.notes}
            placeholder="Instructions de livraison…"
            onChange={(event) => onChange({ notes: event.target.value })}
            disabled={disabled}
          />
          {errors.notes ? (
            <p className="text-xs text-destructive">{errors.notes}</p>
          ) : null}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2 pt-4">
        {showActions ? (
          <>
            <AtomButton
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={disabled}
            >
              Annuler
            </AtomButton>
            <AtomButton type="submit" disabled={disabled}>
              {submitting ? "Enregistrement…" : "Créer la livraison"}
            </AtomButton>
          </>
        ) : null}
      </div>
    </form>
  )
}
// ============================================================================
// Formulaire : Nouvelle vente au comptant
// ============================================================================

type VenteComptantFormValues = {
  client_id: string
  depot_id: string
  point_of_sale_id: string
  mode_paiement: ApiModePaiement
  mobile_money_provider: ApiMobileMoneyProvider | ""
  offert: boolean
  montant_encaisse: string
  notes: string
  article_id: string
  qty: string
  /** PU TTC saisi ; l'API le déduit du PV TTC de l'article si laissé vide. */
  unit_price_ttc: string
}

type VenteComptantFormErrors = Partial<
  Record<keyof VenteComptantFormValues, string>
>

function createEmptyVenteComptantForm(): VenteComptantFormValues {
  return {
    client_id: "",
    depot_id: "",
    point_of_sale_id: "",
    mode_paiement: "ESPECES",
    mobile_money_provider: "",
    offert: false,
    montant_encaisse: "",
    notes: "",
    article_id: "",
    qty: "",
    unit_price_ttc: "",
  }
}

const MODE_PAIEMENT_OPTIONS: { value: ApiModePaiement; label: string }[] = [
  { value: "ESPECES", label: "Espèces" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "CARTE", label: "Carte bancaire" },
  { value: "VIREMENT", label: "Virement" },
  { value: "CHEQUE", label: "Chèque" },
  { value: "DEVISES", label: "Devises" },
  { value: "COMPTE", label: "En compte" },
  { value: "AUTRE", label: "Autre" },
]

const MOBILE_MONEY_PROVIDER_OPTIONS = [
  { value: "MVOLA", label: "Mvola" },
  { value: "AIRTEL_MONEY", label: "Airtel Money" },
  { value: "ORANGE_MONEY", label: "Orange Money" },
]

// A13–A17 activent les modes définis par la grille des permissions.
function filterPaymentModes(hasPermission: (code: string) => boolean) {
  return MODE_PAIEMENT_OPTIONS.filter(({ value }) => {
    switch (value) {
      case "MOBILE_MONEY":
        return hasPermission("A13")
      case "CHEQUE":
        return hasPermission("A14")
      case "DEVISES":
        return hasPermission("A15")
      case "COMPTE":
        return hasPermission("A16")
      case "CARTE":
        return hasPermission("A17")
      default:
        return true
    }
  })
}
function VenteComptantForm({
  formId,
  showActions = true,
  values,
  errors,
  clients,
  depots,
  articles,
  isSuperadmin,
  paymentModeOptions = MODE_PAIEMENT_OPTIONS,
  showMontantEncaisse = true,
  submitting,
  onChange,
  onSubmit,
  onCancel,
}: {
  formId: string
  showActions?: boolean
  values: VenteComptantFormValues
  errors: VenteComptantFormErrors
  clients: ApiClientOptionVente[]
  depots: ApiDepotOption[]
  articles: { article_id: string; article_name: string; article_code: string }[]
  isSuperadmin?: boolean
  paymentModeOptions?: { value: ApiModePaiement; label: string }[]
  showMontantEncaisse?: boolean
  submitting: boolean
  onChange: (patch: Partial<VenteComptantFormValues>) => void
  onSubmit: () => void
  onCancel: () => void
}) {
  const disabled = submitting
  const effectiveMode = paymentModeOptions.some(
    (option) => option.value === values.mode_paiement
  )
    ? values.mode_paiement
    : "ESPECES"
  const clientOptions = [
    { value: NONE_OPTION, label: "Aucun client" },
    ...clients.map((c) => ({
      value: c.client_id,
      label: `${c.client_name} · ${c.client_telephone ?? ""}`,
    })),
  ]
  const depotOptions = depots.map((d) => ({
    value: d.depot_id,
    label: `${d.depot_name} · ${d.depot_code}`,
  }))
  const articleOptions = articles.map((a) => ({
    value: a.article_id,
    label: `${a.article_name} · ${a.article_code}`,
  }))

  return (
    <form
      id={formId}
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <section className="grid gap-4">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-sm font-medium">Nouvelle vente au comptant</h4>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-md border p-3 sm:col-span-2">
            <Checkbox
              id={`${formId}-offert`}
              checked={values.offert}
              onCheckedChange={(checked) =>
                onChange({
                  offert: checked === true,
                  ...(checked === true
                    ? { mobile_money_provider: "", montant_encaisse: "" }
                    : {}),
                })
              }
              disabled={disabled}
            />
            <label
              htmlFor={`${formId}-offert`}
              className="grid cursor-pointer gap-0.5 text-sm"
            >
              <span className="font-medium">Offert</span>
              <span className="text-xs text-muted-foreground">
                Montant nul, stock déduit.
              </span>
            </label>
          </div>
          <MSelectField
            label="Client"
            value={values.client_id || NONE_OPTION}
            onValueChange={(value) =>
              onChange({ client_id: value === NONE_OPTION ? "" : value })
            }
            options={clientOptions}
            error={errors.client_id}
            disabled={disabled}
            required={values.mode_paiement === "COMPTE" && !values.offert}
            searchPlaceholder="Rechercher un client…"
          />
          <MSelectField
            label="Dépôt source"
            value={values.depot_id}
            onValueChange={(value) => onChange({ depot_id: value })}
            options={depotOptions}
            placeholder="Sélectionner un dépôt…"
            error={errors.depot_id}
            disabled={disabled}
            required
            searchPlaceholder="Rechercher un dépôt…"
          />
          <MSelectField
            label="Mode de paiement"
            value={effectiveMode}
            onValueChange={(value) =>
              onChange({
                mode_paiement: value as ApiModePaiement,
                ...(value === "MOBILE_MONEY"
                  ? {}
                  : { mobile_money_provider: "" }),
                ...(value === "COMPTE" ? { montant_encaisse: "" } : {}),
              })
            }
            options={paymentModeOptions}
            error={errors.mode_paiement}
            disabled={disabled || values.offert}
            required
            searchPlaceholder="Rechercher un mode de paiement…"
          />
          {!values.offert && values.mode_paiement === "MOBILE_MONEY" ? (
            <MSelectField
              label="Opérateur Mobile Money"
              value={values.mobile_money_provider}
              onValueChange={(value) =>
                onChange({
                  mobile_money_provider: value as ApiMobileMoneyProvider,
                })
              }
              options={MOBILE_MONEY_PROVIDER_OPTIONS}
              error={errors.mobile_money_provider}
              disabled={disabled}
              required
              placeholder="Sélectionner un opérateur…"
            />
          ) : null}
          {isSuperadmin ? (
            <MField
              label="Point de vente (UUID)"
              value={values.point_of_sale_id}
              error={errors.point_of_sale_id}
              placeholder="00000000-0000-0000-0000-000000000000"
              onChange={(event) =>
                onChange({ point_of_sale_id: event.target.value.trim() })
              }
              autoComplete="off"
              disabled={disabled}
              required
            />
          ) : null}
          <MSelectField
            label="Article"
            value={values.article_id}
            onValueChange={(value) => onChange({ article_id: value })}
            options={articleOptions}
            placeholder="Sélectionner un article…"
            error={errors.article_id}
            disabled={disabled}
            required
            searchPlaceholder="Rechercher un article…"
          />
          <MField
            label="Quantité vendue"
            value={values.qty}
            error={errors.qty}
            placeholder="0.000"
            inputMode="decimal"
            onChange={(event) => onChange({ qty: event.target.value })}
            autoComplete="off"
            disabled={disabled}
            required
          />
          <MField
            label="Prix unitaire TTC"
            value={values.unit_price_ttc}
            error={errors.unit_price_ttc}
            placeholder="Laissez vide pour utiliser le PV TTC de l'article"
            inputMode="decimal"
            onChange={(event) =>
              onChange({ unit_price_ttc: event.target.value })
            }
            autoComplete="off"
            disabled={disabled || values.offert}
          />
          {showMontantEncaisse &&
          !values.offert &&
          values.mode_paiement !== "COMPTE" ? (
            <MField
              label="Montant encaissé"
              type="number"
              value={values.montant_encaisse}
              error={errors.montant_encaisse}
              placeholder="0"
              onChange={(event) =>
                onChange({ montant_encaisse: event.target.value })
              }
              disabled={disabled}
            />
          ) : null}
        </div>
        <div className="grid gap-1.5">
          <AtomLabel htmlFor="venteComptantNotes">Notes</AtomLabel>
          <AtomTextarea
            id="venteComptantNotes"
            rows={2}
            value={values.notes}
            placeholder="Informations de paiement…"
            onChange={(event) => onChange({ notes: event.target.value })}
            disabled={disabled}
          />
          {errors.notes ? (
            <p className="text-xs text-destructive">{errors.notes}</p>
          ) : null}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2 pt-4">
        {showActions ? (
          <>
            <AtomButton
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={disabled}
            >
              Annuler
            </AtomButton>
            <AtomButton type="submit" disabled={disabled}>
              {submitting ? "Enregistrement…" : "Valider la vente"}
            </AtomButton>
          </>
        ) : null}
      </div>
    </form>
  )
}
// ============================================================================
// Page principale
// ============================================================================

export default function VentesPage() {
  useCurrencyUpdates()
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const isAdmin = user?.role === "admin"
  const isSuperadmin = user?.role === "superadmin"
  const pointOfSaleId = user?.point_of_sale_id ?? undefined

  // Actions POS activables/désactivables via les flags de l'utilisateur connecté.
  const canCreateSales = !isAdmin && hasPermission("A11")
  const canAnnulerVente = !isAdmin && hasPermission("A06")
  const canPrintTicket =
    hasPermission("A01") && (isAdmin || hasPermission("A40"))
  // L'accès ADMIN au module remplace le flag historique A40.
  const canInvoice = !isAdmin && hasPermission("A40")
  const canDownloadInvoice = isAdmin || hasPermission("A40")
  const canInputAmount = hasPermission("A10")
  const paymentModeOptions = useMemo(
    () => filterPaymentModes(hasPermission),
    [hasPermission]
  )

  const activeTab =
    parseVentesPath(pathname) ?? parseVentesTab(searchParams.get("tab"))
  const isAdminSalesView = isAdmin && activeTab === "comptant"
  const reportView =
    parseVentesReportPath(pathname) ??
    parseVentesReportView(searchParams.get("report"))

  // --- Référentiels (sélecteurs et libellés) ---
  const [clients, setClients] = useState<ApiClientOptionVente[]>([])
  const [depots, setDepots] = useState<ApiDepotOption[]>([])
  const [articles, setArticles] = useState<ApiArticleOption[]>([])
  const [families, setFamilies] = useState<ApiArticleFamily[]>([])
  const [commandeOptions, setCommandeOptions] = useState<ApiCommandeVente[]>([])
  const [pointOfSaleNames, setPointOfSaleNames] = useState<
    Record<string, string>
  >({})

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false

    pointOfSaleService
      .listPointOfSaleOptions()
      .then(({ options }) => {
        if (cancelled) return
        setPointOfSaleNames(
          Object.fromEntries(options.map(({ id, name }) => [id, name]))
        )
      })
      .catch((error: unknown) => {
        if (cancelled) return
        toast.error(
          error instanceof ApiError
            ? error.message
            : "Impossible de charger les points de vente."
        )
      })

    return () => {
      cancelled = true
    }
  }, [isAdmin])

  // --- Filtres ---
  const [clientFilter, setClientFilter] = useState("all")
  const [posFilter, setPosFilter] = useState("")
  const [appliedPosFilter, setAppliedPosFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [adminSalesDateFrom, setAdminSalesDateFrom] = useState("")
  const [adminSalesDateTo, setAdminSalesDateTo] = useState("")
  const [appliedAdminSalesDateFrom, setAppliedAdminSalesDateFrom] = useState("")
  const [appliedAdminSalesDateTo, setAppliedAdminSalesDateTo] = useState("")
  const [familyFilter, setFamilyFilter] = useState("all")

  // --- Commandes ---
  const [commandes, setCommandes] = useState<ApiCommandeVente[]>([])
  const [commandesPage, setCommandesPage] = useState(1)
  const [commandesTotal, setCommandesTotal] = useState(0)
  const [commandesLoading, setCommandesLoading] = useState(false)
  const [commandesError, setCommandesError] = useState<string | null>(null)

  // --- Livraisons ---
  const [livraisons, setLivraisons] = useState<ApiBonLivraison[]>([])
  const [livraisonsPage, setLivraisonsPage] = useState(1)
  const [livraisonsTotal, setLivraisonsTotal] = useState(0)
  const [livraisonsLoading, setLivraisonsLoading] = useState(false)
  const [livraisonsError, setLivraisonsError] = useState<string | null>(null)

  // Tri par date des commandes, livraisons et factures (les ventes comptant
  // gardent leur tri par colonne `ventesSortBy` / `ventesSortOrder`).
  const [dateSort, setDateSort] = useState<DateSortOrder>(DEFAULT_DATE_SORT)

  // --- Ventes comptant ---
  const [ventesComptant, setVentesComptant] = useState<ApiVenteComptant[]>([])
  const [ventesComptantPage, setVentesComptantPage] = useState(1)
  const [ventesSortBy, setVentesSortBy] =
    useState<VentesComptantSortBy>("vente_code")
  const [ventesSortOrder, setVentesSortOrder] =
    useState<VentesSortOrder>("DESC")
  const [ventesComptantTotal, setVentesComptantTotal] = useState(0)
  const [ventesComptantLoading, setVentesComptantLoading] = useState(false)
  const [ventesComptantError, setVentesComptantError] = useState<string | null>(
    null
  )

  // --- Rapports ---
  const [reportParArticle, setReportParArticle] = useState<ApiVenteReportRow[]>(
    []
  )
  const [reportParFamille, setReportParFamille] = useState<ApiVenteReportRow[]>(
    []
  )
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  // --- Nouveaux rapports (périodes / par caissier) ---
  const [reportGranularite, setReportGranularite] =
    useState<VenteReportGranularite>("semaine")
  const [reportSource, setReportSource] = useState<VenteReportSource>("tous")
  const [reportPeriodes, setReportPeriodes] =
    useState<ApiVentesReportPeriodes | null>(null)
  const [reportPeriodesLoading, setReportPeriodesLoading] = useState(false)
  const [reportPeriodesError, setReportPeriodesError] = useState<string | null>(
    null
  )
  const [reportCaissiers, setReportCaissiers] =
    useState<ApiVentesReportParCaissier | null>(null)
  const [reportCaissiersLoading, setReportCaissiersLoading] = useState(false)
  const [reportCaissiersError, setReportCaissiersError] = useState<
    string | null
  >(null)

  // --- Factures de vente ---
  const [factures, setFactures] = useState<ApiFactureVente[]>([])
  const [facturesPage, setFacturesPage] = useState(1)
  const [facturesTotal, setFacturesTotal] = useState(0)
  const [facturesLoading, setFacturesLoading] = useState(false)
  const [facturesError, setFacturesError] = useState<string | null>(null)
  const [factureSearchInput, setFactureSearchInput] = useState("")
  const [appliedFactureSearch, setAppliedFactureSearch] = useState("")
  const [factureSourceFilter, setFactureSourceFilter] = useState("all")
  const [viewingFacture, setViewingFacture] = useState<ApiFactureVente | null>(
    null
  )
  const [factureDetailLoading, setFactureDetailLoading] = useState(false)
  const [factureCreateOpen, setFactureCreateOpen] = useState(false)
  const [factureSaving, setFactureSaving] = useState(false)
  const [factureSource, setFactureSource] = useState<"COMPTANT" | "LIVRAISON">(
    "COMPTANT"
  )
  const [factureVenteId, setFactureVenteId] = useState("")
  const [factureLivraisonIds, setFactureLivraisonIds] = useState<string[]>([])
  const [factureInvoiceDate, setFactureInvoiceDate] = useState("")
  const [factureNotes, setFactureNotes] = useState("")

  // --- Annulation d'une vente au comptant ---
  const [annulerVente, setAnnulerVente] = useState<ApiVenteComptant | null>(
    null
  )
  const [annulationMotif, setAnnulationMotif] = useState("")
  const [annulationSaving, setAnnulationSaving] = useState(false)

  // --- Détails ---
  const [viewingCommande, setViewingCommande] =
    useState<ApiCommandeVente | null>(null)
  const [commandeDetailLoading, setCommandeDetailLoading] = useState(false)
  const [viewingLivraison, setViewingLivraison] =
    useState<ApiBonLivraison | null>(null)
  const [livraisonDetailLoading, setLivraisonDetailLoading] = useState(false)
  const [viewingVente, setViewingVente] = useState<ApiVenteComptant | null>(
    null
  )
  const [venteDetailLoading, setVenteDetailLoading] = useState(false)

  // --- Modales de création ---
  const [createCommandeOpen, setCreateCommandeOpen] = useState(false)
  const [commandeSaving, setCommandeSaving] = useState(false)
  const commandeForm = useFormValidation<CommandeVenteFormValues>({
    initialValues: createEmptyCommandeVenteForm,
    rules: {
      article_id: requiredRule("L'article est requis."),
      qty_ordered: positiveQuantityRule(),
      unit_price_ht: decimalRule(),
      notes: maxLengthRule(1000),
      ...(isSuperadmin
        ? {
            point_of_sale_id: [
              requiredRule("Le point de vente est requis."),
              uuidRule(),
            ],
          }
        : {}),
    },
  })

  const [createLivraisonOpen, setCreateLivraisonOpen] = useState(false)
  const [livraisonSaving, setLivraisonSaving] = useState(false)
  const livraisonForm = useFormValidation<BonLivraisonFormValues>({
    initialValues: createEmptyBonLivraisonForm,
    rules: {
      depot_id: requiredRule("Le dépôt source est requis."),
      article_id: requiredRule("L'article est requis."),
      qty_delivered: positiveQuantityRule(),
      unit_price_ht: decimalRule(),
      notes: maxLengthRule(1000),
      ...(isSuperadmin
        ? {
            point_of_sale_id: [
              requiredRule("Le point de vente est requis."),
              uuidRule(),
            ],
          }
        : {}),
    },
  })

  const [createVenteComptantOpen, setCreateVenteComptantOpen] = useState(false)
  const [venteComptantSaving, setVenteComptantSaving] = useState(false)
  const venteComptantForm = useFormValidation<VenteComptantFormValues>({
    initialValues: createEmptyVenteComptantForm,
    rules: {
      depot_id: requiredRule("Le dépôt source est requis."),
      article_id: requiredRule("L'article est requis."),
      qty: positiveQuantityRule(),
      unit_price_ttc: decimalRule(),
      montant_encaisse: decimalRule("Montant encaissé positif attendu."),
      notes: maxLengthRule(1000),
      ...(isSuperadmin
        ? {
            point_of_sale_id: [
              requiredRule("Le point de vente est requis."),
              uuidRule(),
            ],
          }
        : {}),
    },
  })

  // --- Chargement des référentiels ---
  useEffect(() => {
    let cancelled = false

    async function load() {
      const results = await Promise.allSettled([
        clientService.listClientOptions(),
        depotService.listDepotOptions(),
        articleService.listArticleOptions(),
        articleFamilyService.listArticleFamilyOptions(),
        venteService.listCommandesVente({ limit: 100 }),
      ])
      if (cancelled) return

      const [clientsRes, depotsRes, articlesRes, familiesRes, commandesRes] =
        results

      setClients(
        clientsRes.status === "fulfilled" ? clientsRes.value.options : []
      )
      setDepots(depotsRes.status === "fulfilled" ? depotsRes.value.options : [])
      setArticles(
        articlesRes.status === "fulfilled" ? articlesRes.value.options : []
      )
      setFamilies(
        familiesRes.status === "fulfilled" ? familiesRes.value.options : []
      )
      setCommandeOptions(
        commandesRes.status === "fulfilled" ? commandesRes.value.commandes : []
      )

      if (results.some((result) => result.status === "rejected")) {
        const rejected = results.find((result) => result.status === "rejected")
        const reason = rejected?.status === "rejected" ? rejected.reason : null
        toast.error(
          reason instanceof ApiError
            ? reason.message
            : "Erreur de chargement des référentiels"
        )
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  // Recherche différée du POS pour éviter un appel API à chaque frappe.
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedPosFilter(posFilter.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [posFilter])

  // Recherche différée sur le numéro de facture.
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedFactureSearch(factureSearchInput.trim())
      setFacturesPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [factureSearchInput])

  const invalidPosFilter =
    isSuperadmin &&
    appliedPosFilter.length > 0 &&
    !UUID_REGEX.test(appliedPosFilter)
  const posFilterError = invalidPosFilter
    ? "Identifiant de point de vente invalide (UUID attendu)."
    : null

  // --- Commandes ---
  const loadCommandes = useCallback(async () => {
    if (invalidPosFilter) {
      setCommandes([])
      setCommandesTotal(0)
      setCommandesError(posFilterError)
      setCommandesLoading(false)
      return
    }

    setCommandesLoading(true)
    try {
      const response = await venteService.listCommandesVente({
        page: commandesPage,
        limit: PAGE_SIZE,
        sort_order: dateSort,
        client_id: clientFilter === "all" ? undefined : clientFilter,
        point_of_sale_id: isSuperadmin
          ? appliedPosFilter || undefined
          : pointOfSaleId,
      })
      setCommandes(response.commandes)
      setCommandesTotal(response.meta.total)
      setCommandesError(null)
    } catch (error) {
      setCommandes([])
      setCommandesTotal(0)
      setCommandesError(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les commandes de vente."
      )
    } finally {
      setCommandesLoading(false)
    }
  }, [
    appliedPosFilter,
    clientFilter,
    commandesPage,
    dateSort,
    invalidPosFilter,
    isSuperadmin,
    pointOfSaleId,
    posFilterError,
  ])

  useEffect(() => {
    if (activeTab !== "commandes") return
    queueMicrotask(() => void loadCommandes())
  }, [activeTab, loadCommandes])

  // --- Livraisons ---
  const loadLivraisons = useCallback(async () => {
    if (invalidPosFilter) {
      setLivraisons([])
      setLivraisonsTotal(0)
      setLivraisonsError(posFilterError)
      setLivraisonsLoading(false)
      return
    }

    setLivraisonsLoading(true)
    try {
      const response = await venteService.listBonsLivraison({
        page: livraisonsPage,
        limit: PAGE_SIZE,
        sort_order: dateSort,
        client_id: clientFilter === "all" ? undefined : clientFilter,
        point_of_sale_id: isSuperadmin
          ? appliedPosFilter || undefined
          : pointOfSaleId,
      })
      setLivraisons(response.livraisons)
      setLivraisonsTotal(response.meta.total)
      setLivraisonsError(null)
    } catch (error) {
      setLivraisons([])
      setLivraisonsTotal(0)
      setLivraisonsError(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les bons de livraison."
      )
    } finally {
      setLivraisonsLoading(false)
    }
  }, [
    appliedPosFilter,
    clientFilter,
    invalidPosFilter,
    isSuperadmin,
    livraisonsPage,
    dateSort,
    pointOfSaleId,
    posFilterError,
  ])

  useEffect(() => {
    if (activeTab !== "livraisons") return
    queueMicrotask(() => void loadLivraisons())
  }, [activeTab, loadLivraisons])

  // --- Ventes comptant ---
  const loadVentesComptant = useCallback(async () => {
    if (invalidPosFilter) {
      setVentesComptant([])
      setVentesComptantTotal(0)
      setVentesComptantError(posFilterError)
      setVentesComptantLoading(false)
      return
    }

    setVentesComptantLoading(true)
    try {
      const response = await venteService.listVentesComptant({
        page: ventesComptantPage,
        limit: VENTES_COMPTANT_PAGE_SIZE,
        sort_by: ventesSortBy,
        sort_order: ventesSortOrder,
        client_id: clientFilter === "all" ? undefined : clientFilter,
        point_of_sale_id: isSuperadmin
          ? appliedPosFilter || undefined
          : pointOfSaleId,
        date_from: isAdmin
          ? startOfDayIso(appliedAdminSalesDateFrom)
          : undefined,
        date_to: isAdmin ? endOfDayIso(appliedAdminSalesDateTo) : undefined,
      })
      setVentesComptant(response.ventes)
      setVentesComptantTotal(response.meta.total)
      setVentesComptantError(null)
    } catch (error) {
      setVentesComptant([])
      setVentesComptantTotal(0)
      setVentesComptantError(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les ventes au comptant."
      )
    } finally {
      setVentesComptantLoading(false)
    }
  }, [
    appliedPosFilter,
    appliedAdminSalesDateFrom,
    appliedAdminSalesDateTo,
    clientFilter,
    invalidPosFilter,
    isAdmin,
    isSuperadmin,
    pointOfSaleId,
    posFilterError,
    ventesComptantPage,
    ventesSortBy,
    ventesSortOrder,
  ])

  function changeDateSort(order: DateSortOrder) {
    setDateSort(order)
    setCommandesPage(1)
    setLivraisonsPage(1)
    setFacturesPage(1)
  }

  function changeVentesDateSort(order: DateSortOrder) {
    setVentesSortBy("created_at")
    setVentesSortOrder(order)
    setVentesComptantPage(1)
  }

  function handleVentesSort(field: VentesComptantSortBy) {
    setVentesSortOrder(
      field === ventesSortBy && ventesSortOrder === "ASC" ? "DESC" : "ASC"
    )
    setVentesSortBy(field)
    setVentesComptantPage(1)
  }

  useEffect(() => {
    if (activeTab !== "comptant" && !(isAdmin && activeTab === "factures"))
      return
    queueMicrotask(() => void loadVentesComptant())
  }, [activeTab, isAdmin, loadVentesComptant])

  // --- Rapports ---
  const loadReports = useCallback(async () => {
    if (invalidPosFilter) {
      setReportParArticle([])
      setReportParFamille([])
      setReportError(posFilterError)
      setReportLoading(false)
      return
    }

    setReportLoading(true)
    try {
      const query = {
        date_from: startOfDayIso(dateFrom),
        date_to: endOfDayIso(dateTo),
        article_families_id: familyFilter === "all" ? undefined : familyFilter,
        point_of_sale_id: isSuperadmin
          ? appliedPosFilter || undefined
          : pointOfSaleId,
      }
      const [articleRes, familleRes] = await Promise.all([
        venteService.reportParArticle(query),
        venteService.reportParFamille(query),
      ])
      setReportParArticle(articleRes.rows)
      setReportParFamille(familleRes.rows)
      setReportError(null)
    } catch (error) {
      setReportParArticle([])
      setReportParFamille([])
      setReportError(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les rapports."
      )
    } finally {
      setReportLoading(false)
    }
  }, [
    appliedPosFilter,
    dateFrom,
    dateTo,
    familyFilter,
    invalidPosFilter,
    isSuperadmin,
    pointOfSaleId,
    posFilterError,
  ])

  useEffect(() => {
    if (activeTab !== "rapports") return
    queueMicrotask(() => void loadReports())
  }, [activeTab, loadReports])

  // --- Nouveaux rapports (découpage temporel + par caissier) ---
  const loadAnalyses = useCallback(async () => {
    if (invalidPosFilter) {
      setReportPeriodes(null)
      setReportCaissiers(null)
      setReportPeriodesError(posFilterError)
      setReportCaissiersError(posFilterError)
      setReportPeriodesLoading(false)
      setReportCaissiersLoading(false)
      return
    }

    const posId = isSuperadmin ? appliedPosFilter || undefined : pointOfSaleId
    setReportPeriodesLoading(true)
    setReportCaissiersLoading(true)
    try {
      const [periodesRes, caissiersRes] = await Promise.all([
        venteService.reportPeriodes({
          granularite: reportGranularite,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          source: reportSource,
          article_families_id:
            familyFilter === "all" ? undefined : Number(familyFilter),
        }),
        venteService.reportParCaissier({
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          granularite: reportGranularite,
          point_of_sale_id: posId,
        }),
      ])
      setReportPeriodes(periodesRes.report)
      setReportCaissiers(caissiersRes.report)
      setReportPeriodesError(null)
      setReportCaissiersError(null)
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les analyses de ventes."
      setReportPeriodes(null)
      setReportCaissiers(null)
      setReportPeriodesError(message)
      setReportCaissiersError(message)
    } finally {
      setReportPeriodesLoading(false)
      setReportCaissiersLoading(false)
    }
  }, [
    appliedPosFilter,
    dateFrom,
    dateTo,
    familyFilter,
    invalidPosFilter,
    isSuperadmin,
    pointOfSaleId,
    posFilterError,
    reportGranularite,
    reportSource,
  ])

  useEffect(() => {
    if (activeTab !== "rapports" || reportView !== "all") return
    queueMicrotask(() => void loadAnalyses())
  }, [activeTab, loadAnalyses, reportView])

  // --- Factures de vente ---
  const loadFactures = useCallback(async () => {
    if (invalidPosFilter) {
      setFactures([])
      setFacturesTotal(0)
      setFacturesError(posFilterError)
      setFacturesLoading(false)
      return
    }

    setFacturesLoading(true)
    try {
      const response = await venteService.listFacturesVente({
        page: facturesPage,
        limit: PAGE_SIZE,
        sort_order: dateSort,
        client_id: clientFilter === "all" ? undefined : clientFilter,
        source:
          factureSourceFilter === "all"
            ? undefined
            : (factureSourceFilter as ApiFactureVenteSource),
        search: appliedFactureSearch || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        point_of_sale_id: isSuperadmin
          ? appliedPosFilter || undefined
          : pointOfSaleId,
      })
      setFactures(response.factures)
      setFacturesTotal(response.meta.total)
      setFacturesError(null)
    } catch (error) {
      setFactures([])
      setFacturesTotal(0)
      setFacturesError(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de charger les factures de vente."
      )
    } finally {
      setFacturesLoading(false)
    }
  }, [
    appliedFactureSearch,
    appliedPosFilter,
    clientFilter,
    dateFrom,
    dateTo,
    factureSourceFilter,
    facturesPage,
    dateSort,
    invalidPosFilter,
    isSuperadmin,
    pointOfSaleId,
    posFilterError,
  ])

  useEffect(() => {
    if (activeTab !== "factures") return
    queueMicrotask(() => void loadFactures())
  }, [activeTab, loadFactures])

  // --- Détails ---
  async function openCommandeDetails(commande: ApiCommandeVente) {
    setViewingCommande(commande)
    setCommandeDetailLoading(true)
    try {
      const { commande: detail } = await venteService.getCommandeVente(
        commande.commande_id
      )
      setViewingCommande(detail)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Impossible de charger le détail de la commande"
      )
    } finally {
      setCommandeDetailLoading(false)
    }
  }

  async function openLivraisonDetails(livraison: ApiBonLivraison) {
    setViewingLivraison(livraison)
    setLivraisonDetailLoading(true)
    try {
      const { livraison: detail } = await venteService.getBonLivraison(
        livraison.livraison_id
      )
      setViewingLivraison(detail)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Impossible de charger le détail de la livraison"
      )
    } finally {
      setLivraisonDetailLoading(false)
    }
  }

  async function openVenteDetails(vente: ApiVenteComptant) {
    setViewingVente(vente)
    setVenteDetailLoading(true)
    try {
      const { vente: detail } = await venteService.getVenteComptant(
        vente.vente_id
      )
      setViewingVente(detail)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Impossible de charger le détail de la vente"
      )
    } finally {
      setVenteDetailLoading(false)
    }
  }

  async function openFactureDetails(facture: ApiFactureVente) {
    setViewingFacture(facture)
    setFactureDetailLoading(true)
    try {
      const { facture: detail } = await venteService.getFactureVente(
        facture.facture_id
      )
      setViewingFacture(detail)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Impossible de charger le détail de la facture"
      )
    } finally {
      setFactureDetailLoading(false)
    }
  }

  function openAnnulationDialog(vente: ApiVenteComptant) {
    if (!canAnnulerVente) return
    setAnnulerVente(vente)
    setAnnulationMotif("")
  }

  async function handleAnnulerVente() {
    if (!annulerVente || !canAnnulerVente) return
    const motif = annulationMotif.trim()
    if (motif.length < 3 || motif.length > 1000) {
      toast.error("Motif invalide", {
        description: "Saisissez un motif de 3 à 1000 caractères.",
      })
      return
    }
    setAnnulationSaving(true)
    try {
      await venteService.annulerVenteComptant(annulerVente.vente_id, { motif })
      toast.success(`Vente ${annulerVente.vente_code} annulée`)
      setAnnulerVente(null)
      setAnnulationMotif("")
      if (viewingVente?.vente_id === annulerVente.vente_id) {
        setViewingVente(null)
      }
      void loadVentesComptant()
      void loadAnalyses()
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible d'annuler la vente"
      )
    } finally {
      setAnnulationSaving(false)
    }
  }

  async function handleDownloadFacture(
    facture: ApiFactureVente,
    format: FacturePdfFormat = "a4"
  ) {
    try {
      await venteService.downloadFactureVentePdf(facture, format)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Impossible de télécharger la facture"
      )
    }
  }

  /** Impression du ticket d'une vente historique (A01, appel au clic seulement). */
  async function handlePrintTicketVente(vente: ApiVenteComptant) {
    if (!canPrintTicket) return
    try {
      const ticket = await venteService.printVenteTicket(vente.vente_id)
      toast.success(
        ticket.duplicata
          ? `Duplicata n° ${ticket.copie} généré pour ${vente.vente_code}`
          : `Ticket original généré pour ${vente.vente_code}`,
        { description: "Imprimez le PDF ouvert à 100 % (taille réelle)." }
      )
      void loadVentesComptant()
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible d'imprimer le ticket"
      )
    }
  }

  // --- Création ---
  async function refreshCommandeOptions() {
    try {
      const response = await venteService.listCommandesVente({ limit: 100 })
      setCommandeOptions(response.commandes)
    } catch {
      // Silencieux : le sélecteur conserve la liste précédente.
    }
  }

  const handleCreateCommande = async () => {
    if (!canCreateSales) return
    const errors = commandeForm.validate()
    if (hasFormErrors(errors)) {
      commandeForm.setErrors(errors)
      return
    }
    setCommandeSaving(true)
    try {
      const payload: CreateCommandeVentePayload = {
        client_id: commandeForm.values.client_id || undefined,
        point_of_sale_id: isSuperadmin
          ? commandeForm.values.point_of_sale_id || undefined
          : pointOfSaleId,
        notes: commandeForm.values.notes || undefined,
        lines: [
          {
            article_id: commandeForm.values.article_id,
            qty_ordered: Number(
              normalizeDecimal(commandeForm.values.qty_ordered)
            ),
            unit_price_ht: commandeForm.values.unit_price_ht.trim()
              ? Number(normalizeDecimal(commandeForm.values.unit_price_ht))
              : undefined,
          },
        ],
      }
      await venteService.createCommandeVente(payload)
      setCreateCommandeOpen(false)
      commandeForm.reset()
      void loadCommandes()
      void refreshCommandeOptions()
      toast.success("Commande créée avec succès")
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Erreur création commande"
      )
    } finally {
      setCommandeSaving(false)
    }
  }

  const handleCreateLivraison = async () => {
    if (!canCreateSales) return
    const errors = livraisonForm.validate()
    if (hasFormErrors(errors)) {
      livraisonForm.setErrors(errors)
      return
    }
    setLivraisonSaving(true)
    try {
      const payload: CreateBonLivraisonPayload = {
        commande_id: livraisonForm.values.commande_id || undefined,
        client_id: livraisonForm.values.client_id || undefined,
        depot_id: livraisonForm.values.depot_id,
        point_of_sale_id: isSuperadmin
          ? livraisonForm.values.point_of_sale_id || undefined
          : pointOfSaleId,
        notes: livraisonForm.values.notes || undefined,
        lines: [
          {
            article_id: livraisonForm.values.article_id,
            qty_delivered: Number(
              normalizeDecimal(livraisonForm.values.qty_delivered)
            ),
            commande_ligne_id:
              livraisonForm.values.commande_ligne_id || undefined,
            unit_price_ht: livraisonForm.values.unit_price_ht.trim()
              ? Number(normalizeDecimal(livraisonForm.values.unit_price_ht))
              : undefined,
          },
        ],
      }
      await venteService.createBonLivraison(payload)
      setCreateLivraisonOpen(false)
      livraisonForm.reset()
      void loadLivraisons()
      toast.success("Livraison créée avec succès")
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Erreur création livraison"
      )
    } finally {
      setLivraisonSaving(false)
    }
  }

  const handleCreateVenteComptant = async () => {
    if (!canCreateSales) return
    const errors = venteComptantForm.validate()
    if (
      !venteComptantForm.values.offert &&
      venteComptantForm.values.mode_paiement === "MOBILE_MONEY" &&
      !venteComptantForm.values.mobile_money_provider
    ) {
      errors.mobile_money_provider = "Sélectionnez l'opérateur Mobile Money."
    }
    if (
      !venteComptantForm.values.offert &&
      venteComptantForm.values.mode_paiement === "COMPTE" &&
      !venteComptantForm.values.client_id
    ) {
      errors.client_id =
        "Un client enregistré est requis pour une vente en compte."
    }
    if (hasFormErrors(errors)) {
      venteComptantForm.setErrors(errors)
      return
    }
    setVenteComptantSaving(true)
    try {
      const payload: CreateVenteComptantPayload = {
        client_id: venteComptantForm.values.client_id || undefined,
        depot_id: venteComptantForm.values.depot_id,
        point_of_sale_id: isSuperadmin
          ? venteComptantForm.values.point_of_sale_id || undefined
          : pointOfSaleId,
        offert: venteComptantForm.values.offert || undefined,
        mode_paiement: venteComptantForm.values.offert
          ? undefined
          : paymentModeOptions.some(
                (option) =>
                  option.value === venteComptantForm.values.mode_paiement
              )
            ? venteComptantForm.values.mode_paiement
            : "ESPECES",
        mobile_money_provider: venteComptantForm.values.offert
          ? undefined
          : venteComptantForm.values.mobile_money_provider || undefined,
        // Le TTC est calculé par l'API ; seul l'encaissement est transmis.
        montant_encaisse:
          !venteComptantForm.values.offert &&
          canInputAmount &&
          venteComptantForm.values.montant_encaisse.trim()
            ? Number(
                normalizeDecimal(venteComptantForm.values.montant_encaisse)
              )
            : undefined,
        notes: venteComptantForm.values.notes || undefined,
        lines: [
          {
            article_id: venteComptantForm.values.article_id,
            qty: Number(normalizeDecimal(venteComptantForm.values.qty)),
            unit_price_ttc: venteComptantForm.values.offert
              ? 0
              : venteComptantForm.values.unit_price_ttc.trim()
                ? Number(
                    normalizeDecimal(venteComptantForm.values.unit_price_ttc)
                  )
                : undefined,
          },
        ],
      }
      await venteService.createVenteComptant(payload)
      setCreateVenteComptantOpen(false)
      venteComptantForm.reset()
      void loadVentesComptant()
      toast.success("Vente au comptant créée avec succès")
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Erreur création vente comptant"
      )
    } finally {
      setVenteComptantSaving(false)
    }
  }

  function openFactureCreate() {
    if (!canInvoice) return
    // Les sources de facturation ne sont chargées qu'à l'ouverture du formulaire :
    // elles ne sont pas nécessaires à l'affichage de l'onglet Factures.
    if (ventesComptant.length === 0) void loadVentesComptant()
    if (livraisons.length === 0) void loadLivraisons()
    setFactureCreateOpen(true)
  }

  const handleCreateFacture = async () => {
    if (
      (factureSource === "COMPTANT" && !factureVenteId) ||
      (factureSource === "LIVRAISON" && factureLivraisonIds.length === 0)
    ) {
      toast.error(
        factureSource === "COMPTANT"
          ? "Sélectionnez une vente au comptant."
          : "Sélectionnez au moins un bon de livraison."
      )
      return
    }
    const payload: CreateFactureVentePayload = {
      ...(factureSource === "COMPTANT"
        ? { vente_id: factureVenteId }
        : { livraison_ids: factureLivraisonIds }),
      invoice_date: factureInvoiceDate || undefined,
      notes: factureNotes.trim() || undefined,
    }
    setFactureSaving(true)
    try {
      const { facture } = await venteService.createFactureVente(payload)
      toast.success(`Facture ${facture.facture_code} créée`)
      setFactureCreateOpen(false)
      setFactureVenteId("")
      setFactureLivraisonIds([])
      setFactureInvoiceDate("")
      setFactureNotes("")
      void loadFactures()
      void loadVentesComptant()
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.details || error.message
          : "Impossible de créer la facture"
      )
    } finally {
      setFactureSaving(false)
    }
  }

  // --- Barre d'outils ---
  function refreshCurrent() {
    if (activeTab === "commandes") void loadCommandes()
    else if (activeTab === "livraisons") void loadLivraisons()
    else if (activeTab === "comptant") void loadVentesComptant()
    else if (activeTab === "factures") void loadFactures()
    else {
      void loadReports()
      if (reportView === "all") void loadAnalyses()
    }
  }

  function resetFilters() {
    setClientFilter("all")
    setDateSort(DEFAULT_DATE_SORT)
    setPosFilter("")
    setAppliedPosFilter("")
    setDateFrom("")
    setDateTo("")
    setAdminSalesDateFrom("")
    setAdminSalesDateTo("")
    setAppliedAdminSalesDateFrom("")
    setAppliedAdminSalesDateTo("")
    setFamilyFilter("all")
    setFactureSearchInput("")
    setAppliedFactureSearch("")
    setFactureSourceFilter("all")
    setCommandesPage(1)
    setLivraisonsPage(1)
    setVentesComptantPage(1)
    setFacturesPage(1)
  }

  const countLabel =
    activeTab === "commandes"
      ? `${commandesTotal} commande${commandesTotal > 1 ? "s" : ""}`
      : activeTab === "livraisons"
        ? `${livraisonsTotal} livraison${livraisonsTotal > 1 ? "s" : ""}`
        : activeTab === "comptant"
          ? `${ventesComptantTotal} vente${ventesComptantTotal > 1 ? "s" : ""}`
          : activeTab === "factures"
            ? `${facturesTotal} facture${facturesTotal > 1 ? "s" : ""}`
            : `${
                reportView === "famille"
                  ? reportParFamille.length
                  : reportParArticle.length
              } ligne${
                (reportView === "famille"
                  ? reportParFamille.length
                  : reportParArticle.length) > 1
                  ? "s"
                  : ""
              }`

  const currentLoading =
    activeTab === "commandes"
      ? commandesLoading
      : activeTab === "livraisons"
        ? livraisonsLoading
        : activeTab === "comptant"
          ? ventesComptantLoading
          : activeTab === "factures"
            ? facturesLoading
            : reportLoading ||
              (reportView === "all" &&
                (reportPeriodesLoading || reportCaissiersLoading))

  // ============================================================================
  // Rendu
  // ============================================================================

  const adminSalesTable = isAdmin ? (
    <OAdminSalesTable
      sales={ventesComptant}
      clients={clients}
      pointOfSaleNames={pointOfSaleNames}
      page={ventesComptantPage}
      limit={VENTES_COMPTANT_PAGE_SIZE}
      total={ventesComptantTotal}
      loading={ventesComptantLoading}
      error={ventesComptantError}
      sortBy={ventesSortBy}
      sortOrder={ventesSortOrder}
      paymentDisplay={activeTab === "comptant" ? "checkboxes" : "label"}
      onView={(vente) => void openVenteDetails(vente)}
      onRetry={() => void loadVentesComptant()}
      onPageChange={setVentesComptantPage}
      onSort={handleVentesSort}
    />
  ) : null

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Création d'une commande */}
      <Dialog
        open={createCommandeOpen}
        onOpenChange={(open) => {
          if (!open && !commandeSaving) setCreateCommandeOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ClipboardListIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Nouvelle commande de vente</DialogTitle>
              <DialogDescription>
                Le bon de commande (BCV) engage le client sans modifier le
                stock. Le code est généré automatiquement.
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            <CommandeVenteForm
              formId={COMMANDE_FORM_ID}
              showActions={false}
              values={commandeForm.values}
              errors={commandeForm.errors}
              clients={clients}
              articles={articles}
              isSuperadmin={isSuperadmin}
              submitting={commandeSaving}
              onChange={commandeForm.setValues}
              onSubmit={() => void handleCreateCommande()}
              onCancel={() => setCreateCommandeOpen(false)}
            />
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setCreateCommandeOpen(false)}
              disabled={commandeSaving}
            >
              Annuler
            </AtomButton>
            <AtomButton
              type="submit"
              form={COMMANDE_FORM_ID}
              disabled={commandeSaving}
            >
              {commandeSaving ? "Enregistrement…" : "Créer la commande"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Création d'une livraison */}
      <Dialog
        open={createLivraisonOpen}
        onOpenChange={(open) => {
          if (!open && !livraisonSaving) setCreateLivraisonOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TruckIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Nouveau bon de livraison</DialogTitle>
              <DialogDescription>
                Chaque ligne livrée crée une sortie de stock sur le dépôt
                source. Une livraison partielle met à jour la commande liée.
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            <BonLivraisonForm
              formId={LIVRAISON_FORM_ID}
              showActions={false}
              values={livraisonForm.values}
              errors={livraisonForm.errors}
              clients={clients}
              depots={depots}
              articles={articles}
              commandes={commandeOptions}
              isSuperadmin={isSuperadmin}
              submitting={livraisonSaving}
              onChange={livraisonForm.setValues}
              onSubmit={() => void handleCreateLivraison()}
              onCancel={() => setCreateLivraisonOpen(false)}
            />
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setCreateLivraisonOpen(false)}
              disabled={livraisonSaving}
            >
              Annuler
            </AtomButton>
            <AtomButton
              type="submit"
              form={LIVRAISON_FORM_ID}
              disabled={livraisonSaving}
            >
              {livraisonSaving ? "Enregistrement…" : "Créer la livraison"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Création d'une vente au comptant */}
      <Dialog
        open={createVenteComptantOpen}
        onOpenChange={(open) => {
          if (!open && !venteComptantSaving) setCreateVenteComptantOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <WalletIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Nouvelle vente au comptant</DialogTitle>
              <DialogDescription>
                L&apos;encaissement et la sortie de stock sont appliqués à la
                validation (bon de livraison implicite).
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            <VenteComptantForm
              formId={COMPTANT_FORM_ID}
              showActions={false}
              values={venteComptantForm.values}
              errors={venteComptantForm.errors}
              clients={clients}
              depots={depots}
              articles={articles}
              isSuperadmin={isSuperadmin}
              paymentModeOptions={paymentModeOptions}
              showMontantEncaisse={canInputAmount}
              submitting={venteComptantSaving}
              onChange={venteComptantForm.setValues}
              onSubmit={() => void handleCreateVenteComptant()}
              onCancel={() => setCreateVenteComptantOpen(false)}
            />
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setCreateVenteComptantOpen(false)}
              disabled={venteComptantSaving}
            >
              Annuler
            </AtomButton>
            <AtomButton
              type="submit"
              form={COMPTANT_FORM_ID}
              disabled={venteComptantSaving}
            >
              {venteComptantSaving ? "Enregistrement…" : "Valider la vente"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Détail d'une commande */}
      <Dialog
        open={viewingCommande !== null}
        onOpenChange={(open) => {
          if (!open) setViewingCommande(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ClipboardListIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Détail de la commande</DialogTitle>
              <DialogDescription>
                {viewingCommande?.commande_code ?? "Commande de vente"}
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            {commandeDetailLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement du détail…
              </div>
            ) : viewingCommande ? (
              <MVenteDocumentDetails
                fields={[
                  { label: "Code", value: viewingCommande.commande_code },
                  {
                    label: "Client",
                    value: clientVenteLabel(clients, viewingCommande.client_id),
                  },
                  {
                    label: "Statut",
                    value: (
                      <AtomBadge
                        variant={venteStatusBadgeVariant(
                          viewingCommande.status
                        )}
                      >
                        {commandeVenteStatusLabel(viewingCommande.status)}
                      </AtomBadge>
                    ),
                  },
                  {
                    label: "Créée le",
                    value: formatVenteDateTime(viewingCommande.created_at),
                  },
                  {
                    label: "Notes",
                    value: viewingCommande.notes?.trim() || "-",
                  },
                  ...(isSuperadmin
                    ? [
                        {
                          label: "Point de vente",
                          value: (
                            <span className="font-mono text-xs">
                              {viewingCommande.point_of_sale_id}
                            </span>
                          ),
                        },
                      ]
                    : []),
                ]}
                lines={(viewingCommande.lignes ?? []).map((line) => ({
                  key: line.ligne_id,
                  article_id: line.article_id,
                  qty: line.qty_ordered,
                  unit_price_ht: line.unit_price_ht,
                  note: `Livré : ${formatVenteQuantity(line.qty_delivered)}`,
                }))}
                articles={articles}
                qtyLabel="Quantité commandée"
              />
            ) : null}
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setViewingCommande(null)}
            >
              Fermer
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Détail d'une livraison */}
      <Dialog
        open={viewingLivraison !== null}
        onOpenChange={(open) => {
          if (!open) setViewingLivraison(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TruckIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Détail de la livraison</DialogTitle>
              <DialogDescription>
                {viewingLivraison?.livraison_code ?? "Bon de livraison"}
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            {livraisonDetailLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement du détail…
              </div>
            ) : viewingLivraison ? (
              <MVenteDocumentDetails
                fields={[
                  { label: "Code", value: viewingLivraison.livraison_code },
                  {
                    label: "Commande",
                    value: commandeVenteLabel(
                      commandeOptions,
                      viewingLivraison.commande_id
                    ),
                  },
                  {
                    label: "Client",
                    value: clientVenteLabel(
                      clients,
                      viewingLivraison.client_id
                    ),
                  },
                  {
                    label: "Dépôt source",
                    value: depotVenteLabel(depots, viewingLivraison.depot_id),
                  },
                  {
                    label: "Statut",
                    value: (
                      <AtomBadge
                        variant={venteStatusBadgeVariant(
                          viewingLivraison.status
                        )}
                      >
                        {bonLivraisonStatusLabel(viewingLivraison.status)}
                      </AtomBadge>
                    ),
                  },
                  {
                    label: "Créée le",
                    value: formatVenteDateTime(viewingLivraison.created_at),
                  },
                  {
                    label: "Notes",
                    value: viewingLivraison.notes?.trim() || "-",
                  },
                  ...(isSuperadmin
                    ? [
                        {
                          label: "Point de vente",
                          value: (
                            <span className="font-mono text-xs">
                              {viewingLivraison.point_of_sale_id}
                            </span>
                          ),
                        },
                      ]
                    : []),
                ]}
                lines={(viewingLivraison.lignes ?? []).map((line) => ({
                  key: line.ligne_id,
                  article_id: line.article_id,
                  qty: line.qty_delivered,
                  unit_price_ht: line.unit_price_ht,
                  note: line.commande_ligne_id
                    ? "Ligne de commande liée"
                    : undefined,
                }))}
                articles={articles}
                qtyLabel="Quantité livrée"
              />
            ) : null}
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setViewingLivraison(null)}
            >
              Fermer
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Détail d'une vente au comptant */}
      <Dialog
        open={viewingVente !== null}
        onOpenChange={(open) => {
          if (!open) setViewingVente(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader className="flex-row items-start gap-3 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <WalletIcon className="size-5" />
            </div>
            <div className="grid gap-1">
              <DialogTitle>Détail de la vente</DialogTitle>
              <DialogDescription>
                {viewingVente?.vente_code ?? "Vente au comptant"}
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogBody>
            {venteDetailLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement du détail…
              </div>
            ) : viewingVente ? (
              <MVenteDocumentDetails
                fields={[
                  { label: "Code", value: viewingVente.vente_code },
                  {
                    label: "Client",
                    value: clientVenteLabel(clients, viewingVente.client_id),
                  },
                  {
                    label: "Dépôt source",
                    value: depotVenteLabel(depots, viewingVente.depot_id),
                  },
                  {
                    label: "Mode de paiement",
                    value: viewingVente.offert
                      ? "Offert"
                      : viewingVente.mobile_money_provider
                        ? mobileMoneyProviderLabel(
                            viewingVente.mobile_money_provider
                          )
                        : modePaiementLabel(
                            viewingVente.mode_paiement ?? undefined
                          ),
                  },
                  {
                    label: "Montant TTC",
                    value: formatVenteMoney(viewingVente.montant_ttc),
                  },
                  {
                    label: "Montant encaissé",
                    value: formatVenteMoney(viewingVente.montant_encaisse),
                  },
                  {
                    label: "Statut",
                    value: (
                      <AtomBadge
                        variant={venteStatusBadgeVariant(viewingVente.status)}
                      >
                        {venteComptantStatusLabel(viewingVente.status)}
                      </AtomBadge>
                    ),
                  },
                  {
                    label: "Créée le",
                    value: formatVenteDateTime(viewingVente.created_at),
                  },
                  ...(viewingVente.ticket_print_count
                    ? [
                        {
                          label: "Ticket imprimé",
                          value: `${viewingVente.ticket_print_count} fois${
                            viewingVente.ticket_last_printed_at
                              ? ` · ${formatVenteDateTime(viewingVente.ticket_last_printed_at)}`
                              : ""
                          }`,
                        },
                      ]
                    : []),
                  {
                    label: "Notes",
                    value: viewingVente.notes?.trim() || "-",
                  },
                  ...(isSuperadmin
                    ? [
                        {
                          label: "Point de vente",
                          value: (
                            <span className="font-mono text-xs">
                              {viewingVente.point_of_sale_id}
                            </span>
                          ),
                        },
                      ]
                    : []),
                ]}
                lines={(viewingVente.lignes ?? []).map((line) => ({
                  key: line.ligne_id,
                  article_id: line.article_id,
                  qty: line.qty,
                  unit_price_ht: line.unit_price_ht,
                }))}
                articles={articles}
                qtyLabel="Quantité vendue"
              />
            ) : null}
          </DialogBody>
          <DialogFooter>
            {viewingVente && canPrintTicket ? (
              <AtomButton
                variant="outline"
                iconLeft={PrinterIcon}
                onClick={() => void handlePrintTicketVente(viewingVente)}
              >
                Imprimer le ticket
              </AtomButton>
            ) : null}
            <AtomButton variant="outline" onClick={() => setViewingVente(null)}>
              Fermer
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Annulation d'une vente au comptant (admin/superadmin) */}
      <Dialog
        open={annulerVente !== null}
        onOpenChange={(open) => {
          if (!open && !annulationSaving) {
            setAnnulerVente(null)
            setAnnulationMotif("")
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Annuler la vente {annulerVente?.vente_code ?? ""}
            </DialogTitle>
            <DialogDescription>
              Le montant est reversé en stock (mouvement ENTREE) et la vente ne
              compte plus dans les rapports ni les totaux de caisse. Une vente
              facturée ou rattachée à une caisse fermée ne peut plus être
              annulée.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-2">
            <AtomLabel htmlFor="annulation-vente-motif">
              Motif (3 à 1000 caractères)
            </AtomLabel>
            <AtomTextarea
              id="annulation-vente-motif"
              rows={3}
              maxLength={1000}
              value={annulationMotif}
              placeholder="Ex. : erreur de saisie sur la quantité"
              onChange={(event) => setAnnulationMotif(event.target.value)}
            />
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setAnnulerVente(null)}
              disabled={annulationSaving}
            >
              Conserver la vente
            </AtomButton>
            <AtomButton
              variant="destructive"
              iconLeft={BanIcon}
              onClick={() => void handleAnnulerVente()}
              disabled={annulationSaving || annulationMotif.trim().length < 3}
            >
              {annulationSaving ? "Annulation…" : "Annuler la vente"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Création d'une facture de vente */}
      <Dialog
        open={factureCreateOpen}
        onOpenChange={(open) => {
          if (!open && !factureSaving) setFactureCreateOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouvelle facture de vente</DialogTitle>
            <DialogDescription>
              Une facture est émise depuis une vente au comptant ou depuis des
              bons de livraison validés et non facturés. Le numéro est attribué
              par l'API (FAV-00000001).
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-4">
            <Select
              value={factureSource}
              onValueChange={(value) => {
                setFactureSource(value as "COMPTANT" | "LIVRAISON")
                setFactureVenteId("")
                setFactureLivraisonIds([])
              }}
            >
              <SelectTrigger aria-label="Source de la facture">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="COMPTANT">Vente au comptant</SelectItem>
                <SelectItem value="LIVRAISON">Bon de livraison</SelectItem>
              </SelectContent>
            </Select>
            {factureSource === "COMPTANT" ? (
              <MSelectField
                label="Vente à facturer"
                value={factureVenteId}
                onValueChange={setFactureVenteId}
                options={ventesComptant
                  .filter(
                    (vente) => vente.status === "VALIDEE" && !vente.facture_id
                  )
                  .map((vente) => ({
                    value: vente.vente_id,
                    label: `${vente.vente_code} · ${formatVenteMoney(vente.montant_ttc)}`,
                  }))}
                placeholder="Sélectionner une vente…"
                disabled={factureSaving}
                searchPlaceholder="Rechercher une vente…"
              />
            ) : (
              <div className="grid gap-2">
                <AtomLabel>Bons de livraison à facturer</AtomLabel>
                <div className="grid max-h-52 gap-2 overflow-y-auto rounded-lg border p-2">
                  {livraisons
                    .filter((livraison) => livraison.status === "VALIDE")
                    .map((livraison) => (
                      <label
                        key={livraison.livraison_id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={factureLivraisonIds.includes(
                            livraison.livraison_id
                          )}
                          onCheckedChange={(checked) =>
                            setFactureLivraisonIds((previous) =>
                              checked
                                ? [...previous, livraison.livraison_id]
                                : previous.filter(
                                    (id) => id !== livraison.livraison_id
                                  )
                            )
                          }
                        />
                        <span>
                          {livraison.livraison_code} ·{" "}
                          {clientVenteLabel(clients, livraison.client_id)}
                        </span>
                      </label>
                    ))}
                </div>
              </div>
            )}
            <div className="grid gap-1.5">
              <AtomLabel>Date de facture</AtomLabel>
              <MDatePicker
                value={factureInvoiceDate}
                onChange={setFactureInvoiceDate}
                disabled={factureSaving}
              />
            </div>
            <div className="grid gap-1.5">
              <AtomLabel htmlFor="facture-vente-notes">Notes</AtomLabel>
              <AtomTextarea
                id="facture-vente-notes"
                rows={2}
                value={factureNotes}
                placeholder="Mentions complémentaires…"
                onChange={(event) => setFactureNotes(event.target.value)}
                disabled={factureSaving}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <AtomButton
              variant="outline"
              onClick={() => setFactureCreateOpen(false)}
              disabled={factureSaving}
            >
              Annuler
            </AtomButton>
            <AtomButton
              iconLeft={FileTextIcon}
              onClick={() => void handleCreateFacture()}
              disabled={factureSaving}
            >
              {factureSaving ? "Création…" : "Créer la facture"}
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Détail d'une facture de vente */}
      <Dialog
        open={viewingFacture !== null}
        onOpenChange={(open) => {
          if (!open) setViewingFacture(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {viewingFacture?.facture_code ?? "Facture de vente"}
            </DialogTitle>
            <DialogDescription>
              Détail de la facture et lignes figées à l'émission.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {factureDetailLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Chargement…
              </div>
            ) : viewingFacture ? (
              <MVenteDocumentDetails
                articles={articles}
                fields={[
                  { label: "Numéro", value: viewingFacture.facture_code },
                  {
                    label: "Date de facture",
                    value: formatVenteDate(viewingFacture.invoice_date),
                  },
                  {
                    label: "Client",
                    value:
                      viewingFacture.client?.client_name ??
                      clientVenteLabel(clients, viewingFacture.client_id),
                  },
                  {
                    label: "Source",
                    value: factureVenteSourceLabel(viewingFacture.source),
                  },
                  {
                    label: "Statut",
                    value: factureVenteStatusLabel(viewingFacture.status),
                  },
                  {
                    label: "Mode de paiement",
                    value: modePaiementLabel(
                      viewingFacture.mode_paiement ?? undefined
                    ),
                  },
                  {
                    label: "Total HT",
                    value: formatVenteMoney(viewingFacture.montant_ht),
                  },
                  {
                    label: "TVA",
                    value: formatVenteMoney(viewingFacture.montant_tva),
                  },
                  {
                    label: "Total TTC",
                    value: formatVenteMoney(viewingFacture.montant_ttc),
                  },
                  ...(viewingFacture.notes
                    ? [{ label: "Notes", value: viewingFacture.notes }]
                    : []),
                ]}
                lines={(viewingFacture.lignes ?? []).map((ligne) => ({
                  key: ligne.ligne_id,
                  article_id: ligne.article_id,
                  qty: ligne.qty,
                  unit_price_ht: ligne.unit_price_ht,
                  note: `${ligne.article_code} · ${formatVenteMoney(ligne.unit_price_ttc)} TTC · TVA ${ligne.tva_rate} %`,
                }))}
              />
            ) : null}
          </DialogBody>
          <DialogFooter>
            {viewingFacture && canDownloadInvoice ? (
              <>
                <AtomButton
                  variant="outline"
                  iconLeft={FileTextIcon}
                  onClick={() =>
                    void handleDownloadFacture(viewingFacture, "a4")
                  }
                >
                  PDF A4
                </AtomButton>
                <AtomButton
                  variant="outline"
                  iconLeft={PrinterIcon}
                  onClick={() =>
                    void handleDownloadFacture(viewingFacture, "ticket")
                  }
                >
                  Ticket PDF
                </AtomButton>
              </>
            ) : null}
            <AtomButton onClick={() => setViewingFacture(null)}>
              Fermer
            </AtomButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          {isAdminSalesView
            ? "Liste des ventes"
            : isAdmin && activeTab === "factures"
              ? "Factures ventes"
              : "Ventes / Caisse"}
        </h1>
      </header>

      <Card>
        {!isAdminSalesView ? (
          <CardHeader>
            <CardTitle>
              {activeTab === "commandes"
                ? "Commandes"
                : activeTab === "livraisons"
                  ? "Livraisons"
                  : activeTab === "comptant"
                    ? "Ventes comptant"
                    : activeTab === "factures"
                      ? "Factures"
                      : reportView === "article"
                        ? "CA par article"
                        : reportView === "famille"
                          ? "CA par famille"
                          : "Rapports"}
            </CardTitle>
            <CardAction>
              {activeTab === "commandes" && canCreateSales ? (
                <AtomButton
                  iconLeft={PlusIcon}
                  onClick={() => setCreateCommandeOpen(true)}
                  disabled={commandeSaving}
                >
                  Nouvelle commande
                </AtomButton>
              ) : activeTab === "livraisons" && canCreateSales ? (
                <AtomButton
                  iconLeft={PlusIcon}
                  onClick={() => setCreateLivraisonOpen(true)}
                  disabled={livraisonSaving}
                >
                  Nouvelle livraison
                </AtomButton>
              ) : activeTab === "comptant" && canCreateSales ? (
                <AtomButton
                  iconLeft={PlusIcon}
                  onClick={() => setCreateVenteComptantOpen(true)}
                  disabled={venteComptantSaving}
                >
                  Nouvelle vente comptant
                </AtomButton>
              ) : activeTab === "factures" && canInvoice ? (
                <AtomButton
                  iconLeft={PlusIcon}
                  onClick={openFactureCreate}
                  disabled={factureSaving}
                >
                  Nouvelle facture
                </AtomButton>
              ) : null}
            </CardAction>
          </CardHeader>
        ) : null}
        <CardContent className="flex flex-col gap-4">
          {isAdminSalesView ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="grid gap-1.5">
                <AtomLabel>Du</AtomLabel>
                <MDatePicker
                  value={adminSalesDateFrom}
                  onChange={setAdminSalesDateFrom}
                  placeholder="Date de début"
                  className="w-40"
                />
              </div>
              <div className="grid gap-1.5">
                <AtomLabel>Au</AtomLabel>
                <MDatePicker
                  value={adminSalesDateTo}
                  onChange={setAdminSalesDateTo}
                  placeholder="Date de fin"
                  className="w-40"
                />
              </div>
              <AtomButton
                size="sm"
                onClick={() => {
                  if (
                    adminSalesDateFrom &&
                    adminSalesDateTo &&
                    adminSalesDateFrom > adminSalesDateTo
                  ) {
                    toast.error(
                      "La date de début doit précéder la date de fin."
                    )
                    return
                  }
                  setAppliedAdminSalesDateFrom(adminSalesDateFrom)
                  setAppliedAdminSalesDateTo(adminSalesDateTo)
                  setVentesComptantPage(1)
                }}
                disabled={ventesComptantLoading}
              >
                Appliquer
              </AtomButton>
              <AtomButton
                size="sm"
                variant="outline"
                onClick={() => {
                  setAdminSalesDateFrom("")
                  setAdminSalesDateTo("")
                  setAppliedAdminSalesDateFrom("")
                  setAppliedAdminSalesDateTo("")
                  setVentesComptantPage(1)
                }}
                disabled={ventesComptantLoading}
              >
                Réinitialiser
              </AtomButton>
            </div>
          ) : (
            <>
              <div className="flex justify-end">
                <div className="flex items-center gap-2">
                  <AtomBadge variant="secondary">{countLabel}</AtomBadge>
                  <AtomButton
                    size="sm"
                    variant="ghost"
                    iconLeft={RefreshCwIcon}
                    onClick={refreshCurrent}
                    disabled={currentLoading}
                  >
                    Actualiser
                  </AtomButton>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                {activeTab !== "rapports" ? (
                  <Select
                    value={clientFilter}
                    onValueChange={(value) => {
                      setClientFilter(value)
                      setCommandesPage(1)
                      setLivraisonsPage(1)
                      setVentesComptantPage(1)
                    }}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-60"
                      aria-label="Filtrer par client"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent searchPlaceholder="Rechercher un client…">
                      <SelectItem value="all">Tous les clients</SelectItem>
                      {clients.map((client) => (
                        <SelectItem
                          key={client.client_id}
                          value={client.client_id}
                        >
                          {client.client_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                {activeTab === "comptant" ||
                (isAdmin && activeTab === "factures") ? (
                  <MDateSortSelect
                    value={
                      ventesSortBy === "created_at"
                        ? ventesSortOrder
                        : DEFAULT_DATE_SORT
                    }
                    onChange={changeVentesDateSort}
                  />
                ) : activeTab !== "rapports" ? (
                  <MDateSortSelect value={dateSort} onChange={changeDateSort} />
                ) : null}
                {activeTab === "factures" && !isAdmin ? (
                  <>
                    <AtomInput
                      value={factureSearchInput}
                      onChange={(event) =>
                        setFactureSearchInput(event.target.value)
                      }
                      placeholder="Numéro de facture…"
                      aria-label="Rechercher une facture"
                      className="w-52"
                    />
                    <MDatePicker
                      value={dateFrom}
                      onChange={setDateFrom}
                      className="w-40"
                    />
                    <MDatePicker
                      value={dateTo}
                      onChange={setDateTo}
                      className="w-40"
                    />
                    <Select
                      value={factureSourceFilter}
                      onValueChange={(value) => {
                        setFactureSourceFilter(value)
                        setFacturesPage(1)
                      }}
                    >
                      <SelectTrigger
                        size="sm"
                        className="w-44"
                        aria-label="Source de facture"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les sources</SelectItem>
                        <SelectItem value="COMPTANT">Vente comptant</SelectItem>
                        <SelectItem value="LIVRAISON">Livraison</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                ) : null}
                {activeTab === "rapports" ? (
                  <>
                    <MDatePicker
                      value={dateFrom}
                      onChange={setDateFrom}
                      className="w-40"
                    />
                    <MDatePicker
                      value={dateTo}
                      onChange={setDateTo}
                      className="w-40"
                    />
                    {reportView !== "famille" ? (
                      <Select
                        value={familyFilter}
                        onValueChange={setFamilyFilter}
                      >
                        <SelectTrigger
                          size="sm"
                          className="w-56"
                          aria-label="Filtrer par famille"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent searchPlaceholder="Rechercher une famille…">
                          <SelectItem value="all">
                            Toutes les familles
                          </SelectItem>
                          {families.map((family) => (
                            <SelectItem
                              key={family.article_families_id}
                              value={String(family.article_families_id)}
                            >
                              {family.article_families_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : null}
                    {reportView === "all" ? (
                      <>
                        <Select
                          value={reportGranularite}
                          onValueChange={(value) =>
                            setReportGranularite(
                              value as VenteReportGranularite
                            )
                          }
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-32"
                            aria-label="Granularité"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(
                              VENTE_REPORT_GRANULARITE_LABELS
                            ).map(([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={reportSource}
                          onValueChange={(value) =>
                            setReportSource(value as VenteReportSource)
                          }
                        >
                          <SelectTrigger
                            size="sm"
                            className="w-44"
                            aria-label="Source des rapports"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(VENTE_REPORT_SOURCE_LABELS).map(
                              ([value, label]) => (
                                <SelectItem key={value} value={value}>
                                  {label}
                                </SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
                      </>
                    ) : null}
                  </>
                ) : null}

                {isSuperadmin ? (
                  <AtomInput
                    value={posFilter}
                    onChange={(event) => setPosFilter(event.target.value)}
                    placeholder="Filtrer par POS (UUID)"
                    aria-label="Filtrer par point de vente"
                    className="w-72"
                  />
                ) : null}

                <AtomButton
                  size="sm"
                  variant="ghost"
                  iconLeft={RotateCcwIcon}
                  onClick={resetFilters}
                >
                  Réinitialiser
                </AtomButton>
              </div>
            </>
          )}

          {activeTab === "commandes" ? (
            <>
              <OCommandesVenteTable
                commandes={commandes}
                clients={clients}
                loading={commandesLoading}
                error={commandesError}
                showPointOfSale={isSuperadmin}
                onView={(commande) => void openCommandeDetails(commande)}
                onRetry={() => void loadCommandes()}
                dateSort={dateSort}
                onDateSortChange={changeDateSort}
              />
              <MPagination
                page={commandesPage}
                limit={PAGE_SIZE}
                total={commandesTotal}
                disabled={commandesLoading}
                onPageChange={setCommandesPage}
              />
            </>
          ) : activeTab === "livraisons" ? (
            <>
              <OLivraisonsVenteTable
                livraisons={livraisons}
                clients={clients}
                depots={depots}
                commandes={commandeOptions}
                loading={livraisonsLoading}
                error={livraisonsError}
                showPointOfSale={isSuperadmin}
                onView={(livraison) => void openLivraisonDetails(livraison)}
                onRetry={() => void loadLivraisons()}
                dateSort={dateSort}
                onDateSortChange={changeDateSort}
              />
              <MPagination
                page={livraisonsPage}
                limit={PAGE_SIZE}
                total={livraisonsTotal}
                disabled={livraisonsLoading}
                onPageChange={setLivraisonsPage}
              />
            </>
          ) : activeTab === "comptant" ? (
            isAdmin ? (
              adminSalesTable
            ) : (
              <>
                <OVentesComptantTable
                  ventes={ventesComptant}
                  clients={clients}
                  depots={depots}
                  loading={ventesComptantLoading}
                  error={ventesComptantError}
                  showPointOfSale={isSuperadmin}
                  onView={(vente) => void openVenteDetails(vente)}
                  onPrintTicket={
                    canPrintTicket
                      ? (vente) => void handlePrintTicketVente(vente)
                      : undefined
                  }
                  onAnnuler={canAnnulerVente ? openAnnulationDialog : undefined}
                  onRetry={() => void loadVentesComptant()}
                  dateSort={
                    ventesSortBy === "created_at"
                      ? ventesSortOrder
                      : DEFAULT_DATE_SORT
                  }
                  onDateSortChange={changeVentesDateSort}
                />
                <MPagination
                  page={ventesComptantPage}
                  limit={VENTES_COMPTANT_PAGE_SIZE}
                  total={ventesComptantTotal}
                  disabled={ventesComptantLoading}
                  onPageChange={setVentesComptantPage}
                />
              </>
            )
          ) : activeTab === "factures" ? (
            <>
              <OFacturesVenteTable
                factures={factures}
                clients={clients}
                loading={facturesLoading}
                error={facturesError}
                showPointOfSale={isSuperadmin}
                onView={(facture) => void openFactureDetails(facture)}
                onDownloadPdf={
                  canDownloadInvoice
                    ? (facture, format) =>
                        void handleDownloadFacture(facture, format)
                    : undefined
                }
                onRetry={() => void loadFactures()}
                dateSort={dateSort}
                onDateSortChange={changeDateSort}
              />
              <MPagination
                page={facturesPage}
                limit={PAGE_SIZE}
                total={facturesTotal}
                disabled={facturesLoading}
                onPageChange={setFacturesPage}
              />
            </>
          ) : (
            <div className="grid gap-6">
              {reportView !== "famille" ? (
                <OVentesReportTable
                  mode="article"
                  rows={reportParArticle}
                  families={families}
                  loading={reportLoading}
                  error={reportError}
                  onRetry={() => void loadReports()}
                />
              ) : null}
              {reportView !== "article" ? (
                <OVentesReportTable
                  mode="famille"
                  rows={reportParFamille}
                  families={families}
                  loading={reportLoading}
                  error={reportError}
                  onRetry={() => void loadReports()}
                />
              ) : null}
              {reportView === "all" ? (
                <div className="grid gap-6 lg:grid-cols-2">
                  <OVentesReportPeriodes
                    report={reportPeriodes}
                    loading={reportPeriodesLoading}
                    error={reportPeriodesError}
                    onRetry={() => void loadAnalyses()}
                  />
                  <OVentesReportCaissiers
                    report={reportCaissiers}
                    loading={reportCaissiersLoading}
                    error={reportCaissiersError}
                    onRetry={() => void loadAnalyses()}
                  />
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
