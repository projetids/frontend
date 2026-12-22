import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  RefreshCwIcon,
  ShoppingCartIcon,
} from "lucide-react"
import { AtomBadge, AtomButton } from "@/components/atoms"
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
import * as caisseService from "@/services/caisse.service"
import type {
  ApiCaisseMouvementsCourants,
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
    </div>
  )
}
