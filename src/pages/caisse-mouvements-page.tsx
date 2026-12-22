import { useEffect, useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  RefreshCwIcon,
  ShoppingCartIcon,
} from "lucide-react"
import { toast } from "sonner"
import { AtomBadge, AtomButton, AtomInput } from "@/components/atoms"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  ApiCaisseMouvementType,
  ApiCaisseMouvementsCourants,
} from "@/types/api"

// Page « Mouvements de caisse » (CASHIER) : entrées (apports) et sorties
// (retraits) d'espèces de la caisse ouverte. Elles comptent dans les espèces
// théoriques du X de caisse et de la fermeture.
// Source : GET/POST /caisses/session-courante/mouvements.

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: ApiCaisseMouvementsCourants }
  | { status: "closed" }
  | { status: "error"; message: string }

const TYPE_LABELS: Record<ApiCaisseMouvementType, string> = {
  ENTREE: "Entrée",
  SORTIE: "Sortie",
}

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

  const [type, setType] = useState<ApiCaisseMouvementType>("ENTREE")
  const [montant, setMontant] = useState("")
  const [motif, setMotif] = useState("")
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = Number(montant.replace(/\s/g, "").replace(",", "."))
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Le montant doit être supérieur à 0.")
      return
    }
    if (motif.trim().length < 2) {
      setFormError("Le motif est requis.")
      return
    }
    setFormError(null)
    setSaving(true)
    try {
      const { envelope } = await caisseService.createMouvement({
        type,
        montant: Math.round(amount * 100) / 100,
        motif: motif.trim(),
      })
      toast.success(envelope.message)
      setMontant("")
      setMotif("")
      reload()
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.details || err.message
          : "Enregistrement du mouvement impossible"
      )
    } finally {
      setSaving(false)
    }
  }

  const data = state.status === "ready" ? state.data : null

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Mouvements de caisse</h1>
          <p className="text-sm text-muted-foreground">
            Entrées et sorties d&apos;espèces de la caisse ouverte.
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Fond de caisse", data?.fond_ouverture],
                ["Espèces des ventes", data?.especes_ventes],
                ["Entrées", data?.total_entrees],
                ["Sorties", data?.total_sorties],
              ] as const
            ).map(([label, value]) => (
              <Card key={label}>
                <CardContent className="flex flex-col gap-1 pt-6">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  {data ? (
                    <span className="text-xl font-semibold tabular-nums">
                      {formatCurrencyValue(value)}
                    </span>
                  ) : (
                    <Skeleton className="h-7 w-28" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                <span>Nouveau mouvement</span>
                {data ? (
                  <AtomBadge variant="secondary">
                    Espèces théoriques :{" "}
                    {formatCurrencyValue(data.solde_theorique_especes)}
                  </AtomBadge>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(event) => void handleSubmit(event)}
                className="grid gap-4 md:grid-cols-[12rem_12rem_1fr_auto] md:items-end"
              >
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium" htmlFor="mvtType">
                    Type
                  </label>
                  <Select
                    value={type}
                    onValueChange={(value) =>
                      setType(value as ApiCaisseMouvementType)
                    }
                    disabled={saving || !data}
                  >
                    <SelectTrigger id="mvtType" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ENTREE">Entrée (apport)</SelectItem>
                      <SelectItem value="SORTIE">Sortie (retrait)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium" htmlFor="mvtMontant">
                    Montant
                  </label>
                  <AtomInput
                    id="mvtMontant"
                    inputMode="decimal"
                    placeholder="0"
                    value={montant}
                    onChange={(event) => setMontant(event.target.value)}
                    disabled={saving || !data}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium" htmlFor="mvtMotif">
                    Motif
                  </label>
                  <AtomInput
                    id="mvtMotif"
                    placeholder="Ex. apport de monnaie, achat fournitures…"
                    maxLength={255}
                    value={motif}
                    onChange={(event) => setMotif(event.target.value)}
                    disabled={saving || !data}
                  />
                </div>
                <AtomButton
                  type="submit"
                  iconLeft={
                    type === "ENTREE"
                      ? ArrowDownToLineIcon
                      : ArrowUpFromLineIcon
                  }
                  disabled={saving || !data}
                >
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </AtomButton>
              </form>
              {formError ? (
                <p className="mt-3 text-sm text-destructive">{formError}</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                {data
                  ? `Mouvements · Session ${data.session_code}`
                  : "Mouvements"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!data ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-40">Date</TableHead>
                        <TableHead className="w-28">Type</TableHead>
                        <TableHead>Motif</TableHead>
                        <TableHead className="w-40 text-right">
                          Montant
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.mouvements.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="py-6 text-center text-sm text-muted-foreground"
                          >
                            Aucun mouvement sur cette caisse.
                          </TableCell>
                        </TableRow>
                      ) : (
                        data.mouvements.map((m) => (
                          <TableRow key={m.mouvement_id}>
                            <TableCell>
                              {formatDateTime(m.created_at)}
                            </TableCell>
                            <TableCell>
                              <AtomBadge
                                variant={
                                  m.type === "ENTREE" ? "secondary" : "outline"
                                }
                              >
                                {TYPE_LABELS[m.type]}
                              </AtomBadge>
                            </TableCell>
                            <TableCell>{m.motif}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {m.type === "SORTIE" ? "− " : "+ "}
                              {formatCurrencyValue(m.montant)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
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
