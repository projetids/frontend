import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BanknoteIcon,
  DoorOpenIcon,
  LockKeyholeIcon,
  LogOutIcon,
} from "lucide-react"
import { AtomBadge } from "@/components/atoms"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth-context"
import { roleLabel } from "@/lib/roles"
import { useCurrencyUpdates } from "@/lib/currency"
import * as caisseService from "@/services/caisse.service"
import type { ApiCaisseSession } from "@/types/api"

export function HomePage() {
  useCurrencyUpdates()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [currentSession, setCurrentSession] = useState<ApiCaisseSession | null>(
    null
  )
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)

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
      icon: DoorOpenIcon,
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
        {hasOpenSession ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Session {currentSession.session_code} du{" "}
            {currentSession.business_date} encore ouverte
          </p>
        ) : null}
        {sessionError ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {sessionError}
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
    </div>
  )
}
