import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BanknoteIcon,
  DoorOpenIcon,
  LockKeyholeIcon,
  LogOutIcon,
  PlayCircleIcon,
} from "lucide-react"
import { AtomBadge } from "@/components/atoms"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api-client"
import { normalizeDecimal } from "@/lib/articles"
import { roleLabel } from "@/lib/roles"
import { getSession } from "@/lib/token-store"
import * as caisseService from "@/services/caisse.service"
import type { ApiCaisseSession } from "@/types/api"

function parseAmount(value: string): number | null {
  const normalized = normalizeDecimal(value)
  const parsed = Number(normalized)
  return value.trim() && Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

function shouldPromptForSession(caisseSessionId: string): boolean {
  const authSessionId = getSession()?.session_id
  if (!authSessionId) return true

  const key = `ids.cashier-session-choice:${authSessionId}:${caisseSessionId}`
  try {
    if (window.sessionStorage.getItem(key)) return false
    window.sessionStorage.setItem(key, "shown")
  } catch {
    // Le choix reste affiché si le stockage navigateur est indisponible.
  }
  return true
}

export function HomePage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [currentSession, setCurrentSession] = useState<ApiCaisseSession | null>(
    null
  )
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [sessionPromptOpen, setSessionPromptOpen] = useState(false)
  const [closeAmount, setCloseAmount] = useState("")
  const [closeNotes, setCloseNotes] = useState("")
  const [closeError, setCloseError] = useState<string | null>(null)
  const [closingSession, setClosingSession] = useState(false)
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
          if (
            session?.status === "OUVERTE" &&
            shouldPromptForSession(session.session_id)
          ) {
            setSessionPromptOpen(true)
            setCloseAmount(
              String(
                session.montant_theorique_especes ?? session.fond_ouverture
              )
            )
          }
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

  async function closeAndLogout() {
    if (!currentSession) return
    const amount = parseAmount(closeAmount)
    if (amount === null) {
      setCloseError(
        "Saisissez le montant réel des espèces comptées dans le tiroir."
      )
      return
    }

    setClosingSession(true)
    setCloseError(null)
    try {
      await caisseService.closeCaisseSession({
        montant_compte: amount,
        ...(closeNotes.trim() ? { notes: closeNotes.trim() } : {}),
      })
      setSessionPromptOpen(false)
      await quit()
    } catch (err) {
      setCloseError(
        err instanceof ApiError
          ? err.details || err.message
          : "La clôture de la caisse a échoué. Réessayez."
      )
    } finally {
      setClosingSession(false)
    }
  }

  function continueSession() {
    if (currentSession?.is_previous_day) return
    setSessionPromptOpen(false)
    navigate("/caisse")
  }

  async function logoutOnly() {
    setSessionPromptOpen(false)
    await quit()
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
      label: hasOpenSession ? "Quitter sans clôturer" : "Quitter",
      icon: LogOutIcon,
      onClick: () => void quit(),
      disabled: false,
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
          exigent une caisse ouverte. À la fin, comptez toutes les espèces,
          fond compris, puis clôturez pour calculer l&apos;écart. Se déconnecter
          seul ne clôture pas la caisse.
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

      {currentSession?.status === "OUVERTE" ? (
        <AlertDialog open={sessionPromptOpen}>
          <AlertDialogContent className="sm:max-w-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>
                Une session de caisse est encore ouverte
              </AlertDialogTitle>
              <AlertDialogDescription>
                Session {currentSession.session_code} du{" "}
                {currentSession.business_date}.
                {currentSession.is_previous_day
                  ? " Elle doit être clôturée avant toute nouvelle vente."
                  : " Choisissez si vous souhaitez la reprendre ou terminer votre connexion."}
                {" "}Une déconnexion seule laisse la caisse ouverte. Pour la
                clôturer, saisissez le total des espèces comptées, fond compris.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="grid gap-3">
              <div className="grid gap-1.5">
                <label
                  htmlFor="cashierCloseAmount"
                  className="text-sm font-medium"
                >
                  Espèces comptées dans le tiroir (Ariary)
                </label>
                <Input
                  id="cashierCloseAmount"
                  type="number"
                  min={0}
                  step="0.01"
                  value={closeAmount}
                  onChange={(event) => setCloseAmount(event.target.value)}
                  disabled={closingSession || loggingOut}
                />
                <p className="text-xs text-muted-foreground">
                  Le montant théorique actuel est{" "}
                  {currentSession.montant_theorique_especes ??
                    currentSession.fond_ouverture}{" "}
                  Ariary. Comptez tout l&apos;argent du tiroir, fond compris;
                  l&apos;écart est calculé à la clôture.
                </p>
              </div>
              <div className="grid gap-1.5">
                <label
                  htmlFor="cashierCloseNotes"
                  className="text-sm font-medium"
                >
                  Note de clôture (optionnel)
                </label>
                <Input
                  id="cashierCloseNotes"
                  value={closeNotes}
                  onChange={(event) => setCloseNotes(event.target.value)}
                  disabled={closingSession || loggingOut}
                  placeholder="Commentaire sur la clôture"
                />
              </div>
              {closeError ? (
                <p role="alert" className="text-sm text-destructive">
                  {closeError}
                </p>
              ) : null}
            </div>

            <AlertDialogFooter className="sm:flex-col sm:items-stretch">
              <Button
                variant="outline"
                className="w-full"
                disabled={
                  closingSession ||
                  loggingOut ||
                  Boolean(currentSession.is_previous_day)
                }
                onClick={continueSession}
              >
                <PlayCircleIcon />
                Continuer la session précédente
              </Button>
              <Button
                variant="destructive"
                className="w-full"
                disabled={
                  closingSession ||
                  loggingOut ||
                  parseAmount(closeAmount) === null
                }
                onClick={() => void closeAndLogout()}
              >
                <LockKeyholeIcon />
                {closingSession
                  ? "Clôture…"
                  : "Clôturer la caisse et se déconnecter"}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                disabled={closingSession || loggingOut}
                onClick={() => void logoutOnly()}
              >
                <LogOutIcon />
                {loggingOut
                  ? "Déconnexion…"
                  : "Se déconnecter sans clôturer"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  )
}
