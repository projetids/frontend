import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  BanknoteIcon,
  DoorOpenIcon,
  LockKeyholeIcon,
  LogOutIcon,
  PlayCircleIcon,
} from "lucide-react"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { OFeatureGrid } from "@/components/organisms"
import { useAuth } from "@/context/auth-context"
import { roleLabel } from "@/lib/roles"
import { Button } from "@/components/ui/button"
import * as caisseService from "@/services/caisse.service"
import type { ApiCaisseSession } from "@/types/api"

const features = [
  {
    icon: "package",
    title: "Produits",
    description:
      "Catalogue complet du supermarché : prix, catégories et références.",
    badge: "Catalogue",
  },
  {
    icon: "cart",
    title: "Ventes",
    description: "Caisse rapide, tickets et historique des transactions.",
    badge: "Caisse",
  },
  {
    icon: "database",
    title: "Stock",
    description:
      "Inventaire en temps réel et alertes de rupture de stock.",
    badge: "Inventaire",
  },
  {
    icon: "users",
    title: "Utilisateurs",
    description:
      "Comptes et permissions selon le rôle : superadmin, admin, caissier.",
    badge: "Comptes",
  },
  {
    icon: "shield",
    title: "Sécurité",
    description:
      "Sessions, rafraîchissement automatique des tokens et récupération de mot de passe.",
    badge: "Authentification",
  },
  {
    icon: "receipt",
    title: "Rapports",
    description: "Bilan des ventes et suivi de la performance du magasin.",
    badge: "Analyse",
  },
] as const

export function HomePage() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const isCashier = user?.role === "cashier"
  const [currentSession, setCurrentSession] = useState<ApiCaisseSession | null>(null)
  const [sessionLoading, setSessionLoading] = useState(isCashier)
  const [sessionError, setSessionError] = useState<string | null>(null)

  useEffect(() => {
    if (!isCashier) return
    let cancelled = false

    async function loadCurrentSession() {
      setSessionLoading(true)
      setSessionError(null)
      try {
        const { session } = await caisseService.getCurrentCaisseSession()
        if (!cancelled) setCurrentSession(session)
      } catch {
        if (!cancelled) {
          setCurrentSession(null)
          setSessionError("Impossible de vérifier l'état de la caisse. Réessayez.")
        }
      } finally {
        if (!cancelled) setSessionLoading(false)
      }
    }

    void loadCurrentSession()
    return () => {
      cancelled = true
    }
  }, [isCashier])

  async function quit() {
    try {
      await logout()
    } catch {
      // Le nettoyage local de session est assuré par AuthProvider.
    } finally {
      navigate("/login", { replace: true })
    }
  }

  if (isCashier) {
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
      { label: "Quitter", icon: LogOutIcon, onClick: () => void quit(), disabled: false },
    ]
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 py-8">
        <header className="text-center">
          <AtomBadge variant="secondary">{user.user_name} · {roleLabel(user.role)}</AtomBadge>
          <h1 className="mt-4 text-3xl font-semibold">Caisse</h1>
          {sessionError ? <p role="alert" className="mt-2 text-sm text-destructive">{sessionError}</p> : null}
          {hasOpenSession ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Session {currentSession.session_code} · {currentSession.business_date}
            </p>
          ) : null}
        </header>
        <section aria-label="Options du caissier" className="grid gap-4 sm:grid-cols-2">
          {options.map(({ label, icon: Icon, onClick, disabled }) => (
            <Button key={label} variant="outline" disabled={disabled} onClick={onClick}
              className="h-28 justify-start gap-4 px-6 text-lg">
              <Icon className="size-7" />{label}
            </Button>
          ))}
          <Button variant="outline" disabled aria-label="Back office indisponible pour le caissier"
            className="h-28 justify-start gap-4 px-6 text-lg opacity-50">
            <BanknoteIcon className="size-7" />Back office
          </Button>
        </section>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10">
      <section className="flex max-w-2xl flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <AtomBadge variant="outline">Gestion de Supermarché</AtomBadge>
          {user ? (
            <AtomBadge variant="secondary">
              {user.user_name} · {roleLabel(user.role)}
            </AtomBadge>
          ) : null}
        </div>
        <h1 className="text-4xl font-semibold tracking-tight">
          Bienvenue sur IDS{user ? `, ${user.user_name}` : ""}
        </h1>
        <p className="text-muted-foreground text-lg">
          La plateforme IDS centralise la gestion du supermarché&nbsp;:
          catalogue produits, caisse, stock et comptes utilisateurs —
          dans une interface simple et sécurisée.
        </p>
        <div>
          {isCashier ? (
            <AtomButton onClick={() => navigate("/profile")}>
              Mon profil
            </AtomButton>
          ) : (
            <AtomButton onClick={() => navigate("/dashboard")}>
              Ouvrir le tableau de bord
            </AtomButton>
          )}
        </div>
      </section>

      <section id="modules">
        <OFeatureGrid features={[...features]} columns={3} />
      </section>
    </div>
  )
}
