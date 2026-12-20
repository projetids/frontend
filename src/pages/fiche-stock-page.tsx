import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeftIcon, Loader2Icon } from "lucide-react"
import { AtomButton, AtomInput } from "@/components/atoms"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { ApiError } from "@/lib/api-client"
import { formatCurrencyValue, useCurrencyUpdates } from "@/lib/currency"
import * as articleService from "@/services/article.service"
import * as depotService from "@/services/depot.service"
import * as stockService from "@/services/stock.service"
import type { ApiArticle, ApiDepotOption, ApiFicheStock } from "@/types/api"

// Page « Fiche de stock » (ADMIN, SUPERADMIN) : historique des mouvements d'un article
// avec entrées, sorties et solde courant. Source : GET /stock/fiche.

const ALL_DEPOTS = "all"

const REF_TYPE_LABELS: Record<string, string> = {
  BON_ENTREE: "Bon d'entrée",
  BON_SORTIE: "Bon de sortie",
  INVENTAIRE: "Inventaire",
  TRANSFERT: "Transfert",
  ACHAT_BR: "Bon de réception",
  ACHAT_FA: "Facture d'achat",
  VENTE_BL: "Bon de livraison",
  VENTE_COMPTANT: "Vente comptant",
  MANUEL: "Manuel",
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("fr-FR")
}

function formatQty(value: number): string {
  return value ? value.toLocaleString("fr-FR") : "-"
}

export function FicheStockPage() {
  useCurrencyUpdates()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const articleId = searchParams.get("article_id") ?? ""

  const [depots, setDepots] = useState<ApiDepotOption[]>([])
  const [depotId, setDepotId] = useState(ALL_DEPOTS)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [term, setTerm] = useState("")
  const [results, setResults] = useState<ApiArticle[]>([])
  const [searching, setSearching] = useState(false)

  const [ficheData, setFicheData] = useState<ApiFicheStock | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Pas de fiche affichée sans article sélectionné (évite un setState dans l'effet).
  const fiche = articleId ? ficheData : null

  useEffect(() => {
    let active = true
    depotService
      .listDepotOptions()
      .then(({ options }) => {
        if (active) setDepots(options)
      })
      .catch(() => {
        if (active) setDepots([])
      })
    return () => {
      active = false
    }
  }, [])

  // Recherche d'article par désignation ou code (à partir de 2 caractères).
  useEffect(() => {
    const query = term.trim()
    if (query.length < 2) return
    let active = true
    const timer = window.setTimeout(() => {
      setSearching(true)
      articleService
        .listArticles({ search: query, limit: 8 })
        .then(({ articles }) => {
          if (active) setResults(articles)
        })
        .catch(() => {
          if (active) setResults([])
        })
        .finally(() => {
          if (active) setSearching(false)
        })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [term])

  // Chargement de la fiche dès qu'un article est choisi ou qu'un filtre change.
  useEffect(() => {
    if (!articleId) return
    let active = true
    async function loadFiche() {
      setLoading(true)
      setError(null)
      try {
        const { fiche: data } = await stockService.getFicheStock({
          article_id: articleId,
          depot_id: depotId === ALL_DEPOTS ? undefined : depotId,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        })
        if (active) setFicheData(data)
      } catch (err) {
        if (!active) return
        setFicheData(null)
        setError(
          err instanceof ApiError
            ? err.message
            : "Chargement de la fiche de stock impossible"
        )
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadFiche()
    return () => {
      active = false
    }
  }, [articleId, depotId, dateFrom, dateTo])

  function selectArticle(article: ApiArticle) {
    setSearchParams({ article_id: article.article_id })
    setTerm("")
    setResults([])
  }

  const depotName =
    depotId === ALL_DEPOTS
      ? "Tous les dépôts"
      : depots.find((d) => d.depot_id === depotId)?.depot_name ?? "-"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Fiche de stock</h1>
          <p className="text-sm text-muted-foreground">
            Mouvements d&apos;un article : entrées, sorties et solde.
          </p>
        </div>
        <AtomButton
          variant="outline"
          iconLeft={ArrowLeftIcon}
          onClick={() => navigate("/articles")}
        >
          Retour aux articles
        </AtomButton>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recherche</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-2 md:col-span-2">
              <label htmlFor="ficheArticle" className="text-sm font-medium">
                Article (désignation ou code)
              </label>
              <AtomInput
                id="ficheArticle"
                placeholder="Taper au moins 2 caractères…"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
              />
              {term.trim().length >= 2 ? (
                <div className="flex flex-col rounded-md border">
                  {searching ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      Recherche…
                    </p>
                  ) : results.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      Aucun article trouvé.
                    </p>
                  ) : (
                    results.map((article) => (
                      <button
                        key={article.article_id}
                        type="button"
                        onClick={() => selectArticle(article)}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted"
                      >
                        <span className="font-medium">{article.article_name}</span>
                        <span className="text-muted-foreground">
                          {article.article_code}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Dépôt</label>
              <Select value={depotId} onValueChange={setDepotId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Dépôt" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_DEPOTS}>Tous les dépôts</SelectItem>
                  {depots.map((depot) => (
                    <SelectItem key={depot.depot_id} value={depot.depot_id}>
                      {depot.depot_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="ficheDateFrom" className="text-sm font-medium">
                  Du
                </label>
                <AtomInput
                  id="ficheDateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="ficheDateTo" className="text-sm font-medium">
                  Au
                </label>
                <AtomInput
                  id="ficheDateTo"
                  type="date"
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {!articleId ? (
        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          Sélectionnez un article pour afficher sa fiche de stock.
        </p>
      ) : loading && !fiche ? (
        <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          Chargement de la fiche…
        </div>
      ) : error ? (
        <p className="rounded-lg border border-dashed p-6 text-sm text-destructive">
          {error}
        </p>
      ) : fiche ? (
        <Card>
          <CardHeader>
            <CardTitle>{fiche.article.article_name}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Code article</dt>
                <dd className="font-medium">{fiche.article.article_code}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Désignation</dt>
                <dd className="font-medium">{fiche.article.article_name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Prix unitaire TTC</dt>
                <dd className="font-medium">
                  {formatCurrencyValue(fiche.article.article_sale_price_ttc)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Stock réel actuel ({depotName})</dt>
                <dd className="font-medium">{fiche.stock_theorique}</dd>
              </div>
            </dl>

            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date mouvement</TableHead>
                    <TableHead>N° document</TableHead>
                    <TableHead>Type document</TableHead>
                    <TableHead className="text-right">Qté entrée</TableHead>
                    <TableHead className="text-right">Qté sortie</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="bg-muted/50 font-medium">
                    <TableCell colSpan={5}>
                      Stock initial{fiche.date_from ? ` au ${formatDate(fiche.date_from)}` : ""}
                    </TableCell>
                    <TableCell className="text-right">{fiche.opening_qty}</TableCell>
                  </TableRow>
                  {fiche.lines.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        Aucun mouvement sur la période.
                      </TableCell>
                    </TableRow>
                  ) : (
                    fiche.lines.map((line) => (
                      <TableRow key={line.mouvement_id}>
                        <TableCell>{formatDate(line.movement_date)}</TableCell>
                        <TableCell>{line.document}</TableCell>
                        <TableCell>
                          {REF_TYPE_LABELS[line.ref_type] ?? line.ref_type}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatQty(line.qty_in)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatQty(line.qty_out)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {line.balance}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                  <TableRow className="bg-muted/50 font-medium">
                    <TableCell colSpan={3}>Totaux de la période</TableCell>
                    <TableCell className="text-right">{fiche.total_in}</TableCell>
                    <TableCell className="text-right">{fiche.total_out}</TableCell>
                    <TableCell className="text-right">{fiche.closing_qty}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
