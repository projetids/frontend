import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BanknoteIcon,
  DoorOpenIcon,
  LockKeyholeIcon,
  LogOutIcon,
  PlayCircleIcon,
  RefreshCwIcon,
} from "lucide-react"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MPagination } from "@/components/molecules"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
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
import { roleLabel } from "@/lib/roles"
import {
  formatVenteDateTime,
  formatVenteMoney,
  venteComptantStatusLabel,
  ventePaymentLabel,
} from "@/lib/ventes"
import * as caisseService from "@/services/caisse.service"
import * as venteService from "@/services/vente.service"
import type { ApiCaisseSession, ApiVenteComptant } from "@/types/api"

const SALES_PAGE_SIZE = 10

export function HomePage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [currentSession, setCurrentSession] = useState<ApiCaisseSession | null>(
    null
  )
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [sales, setSales] = useState<ApiVenteComptant[]>([])
  const [salesPage, setSalesPage] = useState(1)
  const [salesReloadKey, setSalesReloadKey] = useState(0)
  const [salesTotal, setSalesTotal] = useState(0)
  const [salesLoading, setSalesLoading] = useState(false)
  const [salesError, setSalesError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadCurrentSession() {
      setSessionLoading(true)
      setSessionError(null)
      try {
        const { session } = await caisseService.getCurrentCaisseSession()
        if (!cancelled) {
          setCurrentSession(session)
        }
      } catch {
        if (!cancelled) {
          setCurrentSession(null)
          setSessionError(
            "Impossible de vérifier l'état de la caisse. Réessayez."
          )
        }
      } finally {
        if (!cancelled) setSessionLoading(false)
      }
    }

    void loadCurrentSession()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (currentSession?.status !== "OUVERTE") {
      setSales([])
      setSalesTotal(0)
      setSalesLoading(false)
      setSalesError(null)
      return
    }

    const sessionId = currentSession.session_id
    let cancelled = false

    async function loadSessionSales() {
      setSalesLoading(true)
      setSalesError(null)
      try {
        const response = await venteService.listVentesComptant({
          caisse_session_id: sessionId,
          page: salesPage,
          limit: SALES_PAGE_SIZE,
        })
        if (cancelled) return
        setSales(response.ventes)
        setSalesTotal(response.meta.total)
      } catch (error) {
        if (cancelled) return
        setSales([])
        setSalesTotal(0)
        setSalesError(
          error instanceof ApiError
            ? error.details || error.message
            : "Impossible de charger les ventes de cette session."
        )
      } finally {
        if (!cancelled) setSalesLoading(false)
      }
    }

    void loadSessionSales()
    return () => {
      cancelled = true
    }
  }, [currentSession, salesPage, salesReloadKey])

  async function quit() {
    setLoggingOut(true)
    try {
      await logout()
    } catch {
      // Le nettoyage local de session est assuré par AuthProvider.
    } finally {
      navigate("/login", { replace: true })
      setLoggingOut(false)
    }
  }

  if (!user) return null

  const hasOpenSession = currentSession?.status === "OUVERTE"
  const options = [
    {
      label: hasOpenSession ? "Reprendre la session" : "Ouvrir la caisse",
      icon: hasOpenSession ? PlayCircleIcon : DoorOpenIcon,
      onClick: () => navigate("/caisse"),
      disabled: sessionLoading || Boolean(sessionError),
    },
    {
      label: "Clôturer la caisse",
      icon: LockKeyholeIcon,
      onClick: () => navigate("/caisse", { state: { caisseAction: "close" } }),
      disabled: sessionLoading || !hasOpenSession || Boolean(sessionError),
    },
    {
      label: loggingOut
        ? "Déconnexion…"
        : hasOpenSession
          ? "Quitter sans clôturer"
          : "Quitter",
      icon: LogOutIcon,
      onClick: () => void quit(),
      disabled: loggingOut,
    },
  ]

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 py-8">
      <header className="text-center">
        <AtomBadge variant="secondary">
          {user.user_name} · {roleLabel(user.role)}
        </AtomBadge>
        <h1 className="mt-4 text-3xl font-semibold">Caisse</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
          Au début du service, ouvrez la caisse avec le fond compté. Les ventes
          exigent une caisse ouverte. À la fin, comptez toutes les espèces, fond
          compris, puis clôturez pour calculer l&apos;écart. Se déconnecter seul
          ne clôture pas la caisse.
        </p>
        {sessionError ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {sessionError}
          </p>
        ) : null}
        {hasOpenSession && currentSession ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Session {currentSession.session_code} ·{" "}
            {currentSession.business_date}
          </p>
        ) : null}
      </header>

      <section
        aria-label="Options du caissier"
        className="grid gap-4 sm:grid-cols-2"
      >
        {options.map(({ label, icon: Icon, onClick, disabled }) => (
          <Button
            key={label}
            variant="outline"
            disabled={disabled}
            onClick={onClick}
            className="h-28 justify-start gap-4 px-6 text-lg"
          >
            <Icon className="size-7" />
            {label}
          </Button>
        ))}
        <Button
          variant="outline"
          disabled
          aria-label="Back office indisponible pour le caissier"
          className="h-28 justify-start gap-4 px-6 text-lg opacity-50"
        >
          <BanknoteIcon className="size-7" />
          Back office
        </Button>
      </section>

      {hasOpenSession ? (
        <section aria-labelledby="session-sales-title" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="session-sales-title" className="text-xl font-semibold">
                Ventes de la session
              </h2>
              <p className="text-sm text-muted-foreground">
                Liste des ventes enregistrées depuis l’ouverture de la caisse.
              </p>
            </div>
            <AtomButton
              size="sm"
              variant="outline"
              iconLeft={RefreshCwIcon}
              disabled={salesLoading}
              onClick={() => setSalesReloadKey((key) => key + 1)}
            >
              Actualiser
            </AtomButton>
          </div>

          {salesError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 p-4"
            >
              <p className="text-sm text-destructive">{salesError}</p>
              <AtomButton
                size="sm"
                variant="outline"
                onClick={() => setSalesReloadKey((key) => key + 1)}
              >
                Réessayer
              </AtomButton>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° vente</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Mode de paiement</TableHead>
                    <TableHead>État</TableHead>
                    <TableHead className="text-right">Montant TTC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salesLoading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                      <TableRow key={`sale-skeleton-${index}`}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-8 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : sales.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        Aucune vente enregistrée pour cette session.
                      </TableCell>
                    </TableRow>
                  ) : (
                    sales.map((sale) => (
                      <TableRow key={sale.vente_id}>
                        <TableCell className="font-mono text-xs">
                          {sale.vente_code}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatVenteDateTime(sale.created_at)}
                        </TableCell>
                        <TableCell>
                          {ventePaymentLabel({
                            offert: sale.offert,
                            mode: sale.mode_paiement,
                            provider: sale.mobile_money_provider,
                          })}
                        </TableCell>
                        <TableCell>
                          {venteComptantStatusLabel(sale.status)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatVenteMoney(sale.montant_ttc)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
          {!salesError ? (
            <MPagination
              page={salesPage}
              limit={SALES_PAGE_SIZE}
              total={salesTotal}
              disabled={salesLoading}
              onPageChange={setSalesPage}
            />
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
