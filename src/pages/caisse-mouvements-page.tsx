import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  EyeIcon,
  Loader2Icon,
  RefreshCwIcon,
  ShoppingCartIcon,
} from "lucide-react"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MVenteDocumentDetails } from "@/components/molecules"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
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
import {
  formatVenteDateTime,
  formatVenteMoney,
  mobileMoneyProviderLabel,
  modePaiementLabel,
  venteComptantStatusLabel,
} from "@/lib/ventes"
import * as articleService from "@/services/article.service"
import * as caisseService from "@/services/caisse.service"
import * as venteService from "@/services/vente.service"
import type {
  ApiArticleOption,
  ApiCaisseMouvementsCourants,
  ApiVenteComptant,
} from "@/types/api"

/** Ligne du journal du tiroir : ouverture, vente en espèces, entrée ou sortie. */
type JournalLine = {
  key: string
  date: string | null
  operation: string
  libelle: string
  entree: number
  sortie: number
  solde: number
  /** Renseigné pour une vente : ouvre le détail de la vente. */
  venteId?: string
}

/**
 * Journal chronologique du tiroir à partir du fond d'ouverture.
 * Vente : encaissé en entrée, rendu en sortie (net = min(encaissé, TTC)).
 */
function buildJournal(data: ApiCaisseMouvementsCourants): JournalLine[] {
  type Event = Omit<JournalLine, "solde"> & { time: number }
  const events: Event[] = [
    ...(data.ventes_especes ?? []).map((v) => {
      const encaisse = Number(v.montant_encaisse)
      const net = Number(v.net_tiroir)
      return {
        key: `v-${v.vente_id}`,
        date: v.created_at,
        time: new Date(v.created_at).getTime(),
        operation: "Vente espèces",
        libelle: `${v.vente_code} · TTC ${formatCurrencyValue(v.montant_ttc)}`,
        entree: encaisse,
        sortie: Math.max(encaisse - net, 0),
        venteId: v.vente_id,
      }
    }),
    ...data.mouvements.map((m) => ({
      key: `m-${m.mouvement_id}`,
      date: m.created_at,
      time: new Date(m.created_at).getTime(),
      operation: m.type === "ENTREE" ? "Entrée d'espèces" : "Sortie d'espèces",
      libelle: m.motif,
      entree: m.type === "ENTREE" ? Number(m.montant) : 0,
      sortie: m.type === "SORTIE" ? Number(m.montant) : 0,
    })),
  ].sort((a, b) => a.time - b.time)

  let solde = Number(data.fond_ouverture)
  const lines: JournalLine[] = [
    {
      key: "ouverture",
      date: null,
      operation: "Ouverture",
      libelle: "Fond de caisse",
      entree: solde,
      sortie: 0,
      solde,
    },
  ]
  for (const event of events) {
    solde += event.entree - event.sortie
    lines.push({
      key: event.key,
      date: event.date,
      operation: event.operation,
      libelle: event.libelle,
      entree: event.entree,
      sortie: event.sortie,
      solde,
      venteId: event.venteId,
    })
  }
  return lines
}

// Page « Mouvements de caisse » (CASHIER) : suivi du fond de caisse. Journal du
// tiroir (encaissé et rendu des ventes en espèces, entrées et sorties
// d'espèces) avec le solde après chaque opération. Les entrées / sorties
// comptent dans les espèces théoriques du X de caisse et de la fermeture.
// Source : GET/POST /caisses/session-courante/mouvements.

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: ApiCaisseMouvementsCourants }
  | { status: "closed" }
  | { status: "error"; message: string }

function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })
}

export function CaisseMouvementsPage() {
  useCurrencyUpdates()
  const navigate = useNavigate()
  const [state, setState] = useState<LoadState>({ status: "loading" })
  const [reloadKey, setReloadKey] = useState(0)
  // Détail d'une vente (même présentation que la vue admin des ventes).
  const [venteDetailId, setVenteDetailId] = useState<string | null>(null)
  const [venteDetail, setVenteDetail] = useState<ApiVenteComptant | null>(null)
  const [venteDetailLoading, setVenteDetailLoading] = useState(false)
  const [articleOptions, setArticleOptions] = useState<ApiArticleOption[]>([])

  useEffect(() => {
    let active = true
    articleService
      .listArticleOptions()
      .then(({ options }) => {
        if (active) setArticleOptions(options)
      })
      .catch(() => {
        if (active) setArticleOptions([])
      })
    return () => {
      active = false
    }
  }, [])

  function openVenteDetail(venteId: string) {
    setVenteDetailId(venteId)
    setVenteDetail(null)
    setVenteDetailLoading(true)
    venteService
      .getVenteComptant(venteId)
      .then(({ vente }) => setVenteDetail(vente))
      .catch((err: unknown) => {
        setVenteDetailId(null)
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Impossible de charger le détail de la vente"
        )
      })
      .finally(() => setVenteDetailLoading(false))
  }

  useEffect(() => {
    let active = true
    caisseService
      .getMouvementsCourants()
      .then(({ data }) => {
        if (active) setState({ status: "ready", data })
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof ApiError && err.status === 404) {
          setState({ status: "closed" })
          return
        }
        setState({
          status: "error",
          message:
            err instanceof ApiError
              ? err.details || err.message
              : "Chargement des mouvements de caisse impossible",
        })
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  function reload() {
    setState({ status: "loading" })
    setReloadKey((key) => key + 1)
  }

  const data = state.status === "ready" ? state.data : null
  const journal = useMemo(() => (data ? buildJournal(data) : []), [data])

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Mouvements de caisse</h1>
          <p className="text-sm text-muted-foreground">
            Suivi du fond de caisse : encaissements, monnaie rendue, entrées et
            sorties d&apos;espèces.
          </p>
        </div>
        <AtomButton
          variant="outline"
          iconLeft={RefreshCwIcon}
          onClick={reload}
          disabled={state.status === "loading"}
        >
          Actualiser
        </AtomButton>
      </div>

      {state.status === "closed" ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            <p className="text-sm text-muted-foreground">
              Aucune caisse ouverte. Ouvrez votre caisse pour enregistrer des
              mouvements d&apos;espèces.
            </p>
            <AtomButton
              iconLeft={ShoppingCartIcon}
              onClick={() => navigate("/caisse")}
            >
              Aller à la caisse
            </AtomButton>
          </CardContent>
        </Card>
      ) : state.status === "error" ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            <p className="text-sm text-destructive">{state.message}</p>
            <AtomButton size="sm" variant="outline" onClick={reload}>
              Réessayer
            </AtomButton>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                {data
                  ? `Journal du tiroir · Session ${data.session_code}`
                  : "Journal du tiroir"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!data ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-36">Date</TableHead>
                        <TableHead className="w-40">Opération</TableHead>
                        <TableHead>Libellé</TableHead>
                        <TableHead className="w-36 text-right">
                          Encaissé / entrée
                        </TableHead>
                        <TableHead className="w-36 text-right">
                          Rendu / sortie
                        </TableHead>
                        <TableHead className="w-36 text-right">
                          Solde tiroir
                        </TableHead>
                        <TableHead className="w-16 text-right">
                          <span className="sr-only">Détail</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {journal.map((line) => (
                        <TableRow key={line.key}>
                          <TableCell className="text-sm text-muted-foreground">
                            {line.date ? formatDateTime(line.date) : "-"}
                          </TableCell>
                          <TableCell>
                            <AtomBadge
                              variant={
                                line.operation === "Sortie d'espèces"
                                  ? "outline"
                                  : "secondary"
                              }
                            >
                              {line.operation}
                            </AtomBadge>
                          </TableCell>
                          <TableCell className="max-w-72 truncate">
                            {line.libelle}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {line.entree
                              ? `+ ${formatCurrencyValue(line.entree)}`
                              : "-"}
                          </TableCell>
                          <TableCell className="text-right tabular-nums text-destructive">
                            {line.sortie
                              ? `− ${formatCurrencyValue(line.sortie)}`
                              : "-"}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatCurrencyValue(line.solde)}
                          </TableCell>
                          <TableCell className="text-right">
                            {line.venteId ? (
                              <AtomButton
                                size="icon-sm"
                                variant="ghost"
                                iconLeft={EyeIcon}
                                aria-label="Voir le détail de la vente"
                                title="Voir le détail"
                                onClick={() => openVenteDetail(line.venteId!)}
                              >
                                <span className="sr-only">Voir le détail</span>
                              </AtomButton>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                      {journal.length === 1 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="py-6 text-center text-sm text-muted-foreground"
                          >
                            Aucune vente en espèces ni mouvement sur cette
                            caisse.
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog
        open={venteDetailId !== null}
        onOpenChange={(open) => {
          if (!open) setVenteDetailId(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Détail de la vente</DialogTitle>
            <DialogDescription>
              {venteDetail?.vente_code ?? "Vente au comptant"}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {venteDetailLoading || !venteDetail ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                <Loader2Icon className="size-6 animate-spin" />
                Chargement du détail…
              </div>
            ) : (
              <MVenteDocumentDetails
                fields={[
                  { label: "Code", value: venteDetail.vente_code },
                  {
                    label: "Date",
                    value: formatVenteDateTime(venteDetail.created_at),
                  },
                  {
                    label: "Mode de paiement",
                    value: venteDetail.offert
                      ? "Offert"
                      : venteDetail.mobile_money_provider
                        ? mobileMoneyProviderLabel(
                            venteDetail.mobile_money_provider
                          )
                        : modePaiementLabel(venteDetail.mode_paiement),
                  },
                  {
                    label: "Montant TTC",
                    value: formatVenteMoney(venteDetail.montant_ttc),
                  },
                  {
                    label: "Montant encaissé",
                    value: formatVenteMoney(venteDetail.montant_encaisse),
                  },
                  {
                    label: "Statut",
                    value: venteComptantStatusLabel(venteDetail.status),
                  },
                  {
                    label: "Facturation",
                    value: venteDetail.facture_id ? "Facturée" : "Non facturée",
                  },
                ]}
                lines={(venteDetail.lignes ?? []).map((line) => ({
                  key: line.ligne_id,
                  article_id: line.article_id,
                  qty: line.qty,
                  unit_price_ht: line.unit_price_ht,
                }))}
                articles={articleOptions}
                qtyLabel="Quantité"
              />
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  )
}
