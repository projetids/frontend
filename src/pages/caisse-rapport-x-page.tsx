import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { RefreshCwIcon, ShoppingCartIcon } from "lucide-react"
import { AtomButton } from "@/components/atoms"
import { OCaisseRapportX } from "@/components/organisms"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api-client"
import { useCurrencyUpdates } from "@/lib/currency"
import * as caisseService from "@/services/caisse.service"
import type { ApiCaisseRapportX } from "@/types/api"

// Page « X de caisse » (CASHIER) : chiffre d'affaires de la caisse ouverte,
// sans la fermer. Source : GET /caisses/session-courante/rapport-x.

type LoadState =
  | { status: "loading" }
  | { status: "ready"; rapport: ApiCaisseRapportX }
  | { status: "closed" }
  | { status: "error"; message: string }

export function CaisseRapportXPage() {
  useCurrencyUpdates()
  const navigate = useNavigate()
  const [state, setState] = useState<LoadState>({ status: "loading" })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    caisseService
      .getRapportX()
      .then(({ rapport }) => {
        if (active) setState({ status: "ready", rapport })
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
              : "Chargement du X de caisse impossible",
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

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">X de caisse</h1>
          <p className="text-sm text-muted-foreground">
            Chiffre d&apos;affaires de la caisse ouverte, sans clôture.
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

      <Card>
        <CardHeader>
          <CardTitle>
            {state.status === "ready"
              ? `Journée du ${state.rapport.business_date} · Session ${state.rapport.session_code}`
              : "Session en cours"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {state.status === "loading" ? (
            <Skeleton className="h-60 w-full" />
          ) : state.status === "ready" ? (
            <OCaisseRapportX rapport={state.rapport} />
          ) : state.status === "closed" ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">
                Aucune caisse ouverte. Ouvrez votre caisse pour consulter le X
                de caisse.
              </p>
              <AtomButton
                iconLeft={ShoppingCartIcon}
                onClick={() => navigate("/caisse")}
              >
                Aller à la caisse
              </AtomButton>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-destructive">{state.message}</p>
              <AtomButton size="sm" variant="outline" onClick={reload}>
                Réessayer
              </AtomButton>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
