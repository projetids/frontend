import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  ChartNoAxesCombinedIcon,
  Loader2Icon,
  PackageIcon,
  RefreshCwIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MDatePicker, MSelectField, MVenteDocumentDetails } from "@/components/molecules"
import { OAdminSalesTable } from "@/components/organisms"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/context/auth-context"
import {
  formatArticleDate,
  formatArticlePrice,
  formatArticleQuantity,
} from "@/lib/articles"
import { roleLabel } from "@/lib/roles"
import {
  clientVenteLabel,
  formatVenteDate,
  formatVenteMoney,
  modePaiementLabel,
  ventePaymentLabel,
  venteComptantStatusLabel,
} from "@/lib/ventes"
import * as articleService from "@/services/article.service"
import * as clientService from "@/services/client.service"
import { listPointOfSaleOptions } from "@/services/point-of-sale.service"
import * as venteService from "@/services/vente.service"
import {
  getDashboardStats,
  getSuperadminDashboard,
  getStockStats,
  getUtilisateursStats,
  getVentesStats,
} from "@/services/stats.service"
import type {
  ApiRole,
  ApiArticleOption,
  ApiClientOption,
  ApiStatsDashboard,
  ApiSuperadminDashboard,
  ApiStatsStock,
  ApiStatsUtilisateurs,
  ApiStatsVentes,
  ApiVenteComptant,
  StatsQuery,
} from "@/types/api"

type StatsFilters = {
  date_from: string
  date_to: string
  point_of_sale_id: string
}

const EMPTY_FILTERS: StatsFilters = {
  date_from: "",
  date_to: "",
  point_of_sale_id: "all",
}

const ALL_POS = "all"
const SALES_PAGE_SIZE = 10

function toIsoDate(value: string, endOfDay: boolean): string | undefined {
  if (!value) return undefined
  const time = endOfDay ? "T23:59:59.999" : "T00:00:00.000"
  const parsed = new Date(`${value}${time}`)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
}

function buildQuery(filters: StatsFilters): StatsQuery {
  return {
    date_from: toIsoDate(filters.date_from, false),
    date_to: toIsoDate(filters.date_to, true),
    point_of_sale_id:
      filters.point_of_sale_id === ALL_POS
        ? undefined
        : filters.point_of_sale_id,
  }
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string
  value: string
  hint?: string
  icon: LucideIcon
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardDescription>{label}</CardDescription>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <span className="text-2xl font-semibold tracking-tight">{value}</span>
        {hint ? (
          <span className="text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </CardContent>
    </Card>
  )
}

function RoleRow({ role, count }: { role: ApiRole; count: number }) {
  return (
    <TableRow>
      <TableCell className="px-2 py-1.5 text-left capitalize">
        {roleLabel(role)}
      </TableCell>
      <TableCell className="px-2 py-1.5 text-right font-medium">
        {count}
      </TableCell>
    </TableRow>
  )
}

export function StatsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === "admin"
  const isSuperadmin = user?.role === "superadmin"
  const canViewSales = isAdmin
  const [filters, setFilters] = useState<StatsFilters>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<StatsQuery>({})
  const [dashboard, setDashboard] = useState<ApiStatsDashboard | null>(null)
  const [superadmin, setSuperadmin] = useState<ApiSuperadminDashboard | null>(null)
  const [ventes, setVentes] = useState<ApiStatsVentes | null>(null)
  const [stock, setStock] = useState<ApiStatsStock | null>(null)
  const [utilisateurs, setUtilisateurs] = useState<ApiStatsUtilisateurs | null>(
    null
  )
  const [posOptions, setPosOptions] = useState<
    { value: string; label: string }[]
  >([])
  const [sales, setSales] = useState<ApiVenteComptant[]>([])
  const [salesClients, setSalesClients] = useState<ApiClientOption[]>([])
  const [salesArticles, setSalesArticles] = useState<ApiArticleOption[]>([])
  const [salesPage, setSalesPage] = useState(1)
  const [salesTotal, setSalesTotal] = useState(0)
  const [salesLoading, setSalesLoading] = useState(false)
  const [salesError, setSalesError] = useState<string | null>(null)
  const [viewingSale, setViewingSale] = useState<ApiVenteComptant | null>(null)
  const [saleDetailLoading, setSaleDetailLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isSuperadmin && !isAdmin) return
    let active = true
    listPointOfSaleOptions()
      .then(({ options }) => {
        if (!active) return
        setPosOptions(
          options.map((pos) => ({
            value: pos.id,
            label: `${pos.name} (${pos.point_of_sale_code})`,
          }))
        )
      })
      .catch(() => {
        if (active) toast.error("Impossible de charger les points de vente")
      })
    return () => {
      active = false
    }
  }, [isAdmin, isSuperadmin])

  useEffect(() => {
    if (!canViewSales) return
    let active = true
    void Promise.allSettled([
      clientService.listClientOptions(),
      articleService.listArticleOptions(),
    ]).then(([clientsResult, articlesResult]) => {
      if (!active) return
      setSalesClients(
        clientsResult.status === "fulfilled" ? clientsResult.value.options : []
      )
      setSalesArticles(
        articlesResult.status === "fulfilled" ? articlesResult.value.options : []
      )
    })
    return () => {
      active = false
    }
  }, [canViewSales])

  const load = useCallback(async (query: StatsQuery) => {
    setLoading(true)
    setError(null)
    try {
      const [dashboardRes, ventesRes, stockRes, usersRes, superadminRes] =
        await Promise.all([
          getDashboardStats(query),
          getVentesStats(query),
          getStockStats(query),
          getUtilisateursStats(query),
          isSuperadmin ? getSuperadminDashboard(query) : Promise.resolve(null),
        ])
      setDashboard(dashboardRes.stats)
      setVentes(ventesRes.stats)
      setStock(stockRes.stats)
      setUtilisateurs(usersRes.stats)
      if (superadminRes) setSuperadmin(superadminRes.stats)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inattendue"
      setError(message)
      toast.error("Statistiques indisponibles", { description: message })
    } finally {
      setLoading(false)
    }
  }, [isSuperadmin])

  useEffect(() => {
    if (isAdmin) return
    // Diffère le chargement pour éviter un setState synchrone dans l'effet.
    queueMicrotask(() => void load(applied))
  }, [applied, isAdmin, load])

  const loadSales = useCallback(async () => {
    if (!canViewSales) {
      setSales([])
      setSalesTotal(0)
      return
    }
    setSalesLoading(true)
    setSalesError(null)
    try {
      const response = await venteService.listVentesComptant({
        page: salesPage,
        limit: SALES_PAGE_SIZE,
        date_from: applied.date_from,
        date_to: applied.date_to,
        point_of_sale_id: applied.point_of_sale_id,
      })
      setSales(response.ventes)
      setSalesTotal(response.meta.total)
    } catch (err) {
      setSales([])
      setSalesTotal(0)
      setSalesError(
        err instanceof Error ? err.message : "Impossible de charger les ventes."
      )
    } finally {
      setSalesLoading(false)
    }
  }, [applied, canViewSales, salesPage])

  useEffect(() => {
    queueMicrotask(() => void loadSales())
  }, [loadSales])

  async function openSaleDetails(sale: ApiVenteComptant) {
    setViewingSale(sale)
    setSaleDetailLoading(true)
    try {
      const { vente: detail } = await venteService.getVenteComptant(sale.vente_id)
      setViewingSale(detail)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Impossible de charger le détail de la vente."
      )
    } finally {
      setSaleDetailLoading(false)
    }
  }

  function handleApply() {
    if (filters.date_from && filters.date_to && filters.date_to < filters.date_from) {
      setError("La date de fin doit être postérieure à la date de début.")
      return
    }
    setSalesPage(1)
    setApplied(buildQuery(filters))
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS)
    setSalesPage(1)
    setApplied({})
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <AtomBadge variant="outline" className="w-fit">
            {isAdmin ? "Ventes" : "Analyse"}
          </AtomBadge>
          <h1 className="text-3xl font-semibold tracking-tight">
            {isAdmin ? "Ventes" : "Tableau de bord"}
          </h1>
          <p className="text-muted-foreground">
            {isAdmin
              ? "Consultez les ventes et les encaissements de votre point de vente."
              : "Indicateurs de ventes, de stock et d'utilisateurs."}
          </p>
        </div>
        <AtomButton
          variant="outline"
          iconLeft={RefreshCwIcon}
          disabled={isAdmin ? salesLoading : loading}
          onClick={() => {
            if (isAdmin) void loadSales()
            else void load(applied)
          }}
        >
          Actualiser
        </AtomButton>
      </section>

      {isSuperadmin && superadmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Tableau de bord superadmin</CardTitle>
            <CardDescription>
              Synthèse plateforme - {superadmin.period.date_from} →{" "}
              {superadmin.period.date_to}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm text-muted-foreground">Points de vente</p>
              <p className="text-2xl font-semibold">
                {superadmin.resume.points_de_vente.total}{" "}
                <span className="text-sm text-muted-foreground">
                  ({superadmin.resume.points_de_vente.avec_ventes} avec ventes)
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">CA TTC</p>
              <p className="text-2xl font-semibold">{superadmin.resume.ca_ttc}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Ventes</p>
              <p className="text-2xl font-semibold">{superadmin.resume.nb_ventes}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Utilisateurs</p>
              <p className="text-2xl font-semibold">
                {superadmin.resume.utilisateurs}{" "}
                <span className="text-sm text-muted-foreground">
                  ({superadmin.resume.utilisateurs_actifs_7j} actifs 7j)
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Demandes admin en attente</p>
              <p className="text-2xl font-semibold">
                {superadmin.resume.demandes_admin_en_attente}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Caisses ouvertes</p>
              <p className="text-2xl font-semibold">
                {superadmin.resume.caisses_ouvertes}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Alertes</p>
              <p className="text-2xl font-semibold">
                {superadmin.resume.alertes.critique +
                  superadmin.resume.alertes.attention +
                  superadmin.resume.alertes.info}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card size="sm">
        <CardContent
          className={`grid gap-4 pt-(--card-spacing) ${
            isAdmin
              ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              : "sm:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="stats-date-from">
              Du
            </label>
            <MDatePicker
              value={filters.date_from}
              onChange={(v) =>
                setFilters((current) => ({
                  ...current,
                  date_from: v,
                }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="stats-date-to">
              Au
            </label>
            <MDatePicker
              value={filters.date_to}
              onChange={(v) =>
                setFilters((current) => ({
                  ...current,
                  date_to: v,
                }))
              }
            />
          </div>
          {isSuperadmin ? (
            <MSelectField
              label="Point de vente"
              value={filters.point_of_sale_id}
              onValueChange={(value) =>
                setFilters((current) => ({
                  ...current,
                  point_of_sale_id: value,
                }))
              }
              options={[
                { value: ALL_POS, label: "Tous les points de vente" },
                ...posOptions,
              ]}
            />
          ) : null}
          <div className="flex items-end gap-2">
            <AtomButton
              disabled={isAdmin ? salesLoading : loading}
              onClick={handleApply}
            >
              Appliquer
            </AtomButton>
            <AtomButton
              variant="ghost"
              disabled={isAdmin ? salesLoading : loading}
              onClick={handleReset}
            >
              Réinitialiser
            </AtomButton>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {!isAdmin && dashboard ? (
        <p className="text-muted-foreground text-sm">
          Période&nbsp;: {formatArticleDate(dashboard.period.date_from ?? undefined)} -{" "}
          {formatArticleDate(dashboard.period.date_to ?? undefined)}
        </p>
      ) : null}

      {canViewSales ? (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="grid gap-1">
              <CardTitle>Historique des ventes</CardTitle>
              <CardDescription>
                Historique des ventes au comptant sur la période sélectionnée.
              </CardDescription>
            </div>
            <AtomBadge variant="outline">
              {salesTotal} vente{salesTotal === 1 ? "" : "s"}
            </AtomBadge>
          </CardHeader>
          <CardContent>
            <OAdminSalesTable
              sales={sales}
              clients={salesClients}
              pointOfSaleNames={Object.fromEntries(
                posOptions.map((option) => [option.value, option.label])
              )}
              page={salesPage}
              limit={SALES_PAGE_SIZE}
              total={salesTotal}
              loading={salesLoading}
              error={salesError}
              onView={(sale) => void openSaleDetails(sale)}
              onRetry={() => void loadSales()}
              onPageChange={setSalesPage}
            />
          </CardContent>
        </Card>
      ) : null}

      {!isAdmin ? (
        <>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="CA TTC"
          value={formatArticlePrice(
            dashboard?.ventes.total_ttc ?? ventes?.total_ttc
          )}
          hint={`${formatArticleQuantity(
            dashboard?.ventes.nb_ventes ?? ventes?.nb_ventes
          )} vente(s)`}
          icon={WalletIcon}
        />
        <StatCard
          label="CA HT"
          value={formatArticlePrice(
            dashboard?.ventes.total_ht ?? ventes?.total_ht
          )}
          hint="Hors taxes"
          icon={ChartNoAxesCombinedIcon}
        />
        <StatCard
          label="Articles en stock"
          value={formatArticleQuantity(
            stock?.nb_articles ?? dashboard?.stock.nb_articles
          )}
          hint={`Valeur achat : ${formatArticlePrice(
            stock?.valeur_stock_achat ?? dashboard?.stock.valeur_stock_achat
          )}`}
          icon={PackageIcon}
        />
        <StatCard
          label="Utilisateurs"
          value={formatArticleQuantity(
            utilisateurs?.total ?? dashboard?.utilisateurs.total
          )}
          hint={`${formatArticleQuantity(
            stock?.stock_bas ?? dashboard?.stock.stock_bas
          )} article(s) en stock bas`}
          icon={UsersIcon}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ventes par mode de paiement</CardTitle>
            <CardDescription>
              Répartition du CA HT sur la période sélectionnée.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {ventes?.par_moyen_paiement.length ? (
              <Table showRowDetails>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mode</TableHead>
                    <TableHead className="text-right">Nombre</TableHead>
                    <TableHead className="text-right">CA HT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ventes.par_moyen_paiement.map((row) => (
                    <TableRow key={row.mode_paiement}>
                      <TableCell className="px-2 py-1.5 text-left">
                        {modePaiementLabel(row.mode_paiement)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right">
                        {row.count}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right">
                        {formatArticlePrice(row.total_ht)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground text-sm">
                Aucune vente sur cette période.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Utilisateurs par rôle</CardTitle>
            <CardDescription>
              {utilisateurs?.point_of_sale_id
                ? `Point de vente ${utilisateurs.point_of_sale_id}`
                : "Tous les points de vente"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table showRowDetails={false} className="w-full min-w-0">
              <TableHeader>
                <TableRow>
                  <TableHead>Rôle</TableHead>
                  <TableHead className="text-right">Effectif</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(utilisateurs?.par_role ?? dashboard?.utilisateurs.par_role ?? []).map(
                  (row) => (
                    <RoleRow key={row.role} role={row.role} count={row.count} />
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Valorisation du stock</CardTitle>
            <CardDescription>
              Valeurs d'achat et de vente HT des articles.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md bg-muted/50 px-3 py-2">
              <p className="text-muted-foreground text-xs">Valeur achat</p>
              <p className="text-lg font-semibold">
                {formatArticlePrice(stock?.valeur_stock_achat)}
              </p>
            </div>
            <div className="rounded-md bg-muted/50 px-3 py-2">
              <p className="text-muted-foreground text-xs">Valeur vente HT</p>
              <p className="text-lg font-semibold">
                {formatArticlePrice(stock?.valeur_stock_vente)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ventes récentes</CardTitle>
            <CardDescription>Dernières ventes au comptant.</CardDescription>
          </CardHeader>
          <CardContent>
            {ventes?.ventes_recentes.length ? (
              <div className="max-h-64 overflow-auto">
                <Table showRowDetails>
                  <TableHeader className="sticky top-0 bg-card">
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead className="text-right">Montant TTC</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ventes.ventes_recentes.map((row) => (
                      <TableRow key={row.vente_id}>
                        <TableCell className="px-2 py-1.5 text-left font-medium">
                          {row.vente_code}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right">
                          {formatArticlePrice(row.montant_ttc)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right">
                          {formatArticleDate(row.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Aucune vente récente.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

        </>
      ) : null}

      <Dialog
        open={viewingSale !== null}
        onOpenChange={(open) => {
          if (!open) setViewingSale(null)
        }}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {viewingSale?.vente_code ?? "Détail de la vente"}
            </DialogTitle>
            <DialogDescription>
              Informations et articles de la vente au comptant.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {saleDetailLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Chargement…
              </div>
            ) : viewingSale ? (
              <MVenteDocumentDetails
                articles={salesArticles}
                fields={[
                  { label: "N° document", value: viewingSale.vente_code },
                  {
                    label: "Date",
                    value: formatVenteDate(viewingSale.created_at),
                  },
                  {
                    label: "Point de vente",
                    value:
                      posOptions.find(
                        (option) => option.value === viewingSale.point_of_sale_id
                      )?.label ?? viewingSale.point_of_sale_id,
                  },
                  {
                    label: "Client",
                    value: clientVenteLabel(salesClients, viewingSale.client_id),
                  },
                  {
                    label: "Mode de paiement",
                    value: ventePaymentLabel({
                      offert: viewingSale.offert,
                      mode: viewingSale.mode_paiement,
                      provider: viewingSale.mobile_money_provider,
                    }),
                  },
                  {
                    label: "Statut",
                    value: venteComptantStatusLabel(viewingSale.status),
                  },
                  {
                    label: "Montant TTC",
                    value: formatVenteMoney(viewingSale.montant_ttc),
                  },
                  {
                    label: "Montant encaissé",
                    value: formatVenteMoney(viewingSale.montant_encaisse),
                  },
                  ...(viewingSale.motif_annulation
                    ? [{ label: "Motif d'annulation", value: viewingSale.motif_annulation }]
                    : []),
                  ...(viewingSale.notes
                    ? [{ label: "Notes", value: viewingSale.notes }]
                    : []),
                ]}
                lines={(viewingSale.lignes ?? []).map((line) => ({
                  key: line.ligne_id,
                  article_id: line.article_id,
                  qty: line.qty,
                  unit_price_ht: line.unit_price_ht,
                  note: `${formatVenteMoney(line.unit_price_ttc)} TTC · TVA ${line.tva_rate} %`,
                }))}
              />
            ) : null}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  )
}
