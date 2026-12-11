import { useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { MConfirmDialog } from "@/components/molecules"
import { TAppSidebar } from "@/components/templates/t-app-sidebar"
import { useAuth } from "@/context/auth-context"
import { usePermissions } from "@/context/permissions-context"
import { getNavigationForRole } from "@/lib/navigation"
import { roleLabel } from "@/lib/roles"

// Enveloppe commune des routes protégées : barre latérale, déconnexion
// confirmée et zone de contenu des pages (Outlet). Tous les rôles y accèdent.

export function TAuthenticatedLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const { hasAllPermissions, hasAnyPermission } = usePermissions()
  const [confirmLogout, setConfirmLogout] = useState(false)

  const groups = getNavigationForRole(user?.role, (permissions, requireAll) =>
    requireAll ? hasAllPermissions(permissions) : hasAnyPermission(permissions)
  )

  async function handleLogout() {
    try {
      await logout()
      navigate("/login", { replace: true })
    } catch (err) {
      toast.error("Déconnexion impossible", {
        description: err instanceof Error ? err.message : "Erreur inattendue",
      })
    }
  }

  // Le caissier garde son écran d'accueil dédié, sans les entrées du back office.
  if (user?.role === "cashier" && location.pathname === "/") {
    return <Outlet />
  }

  return (
    <TAppSidebar
      brand="IDS"
      groups={groups}
      user={
        user
          ? {
              name: user.user_name,
              role: roleLabel(user.role),
              href: "/profile",
            }
          : undefined
      }
      onLogout={() => setConfirmLogout(true)}
      footer="IDS - Gestion de Supermarché · Plateforme interne"
    >
      <MConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Se déconnecter ?"
        description={
          user?.role === "cashier"
            ? "Votre session utilisateur sera fermée. Une caisse encore ouverte ne sera pas clôturée et devra être reprise ou clôturée ensuite."
            : "Votre session sera fermée sur cet appareil. Voulez-vous continuer ?"
        }
        confirmLabel="Se déconnecter"
        destructive
        onConfirm={() => void handleLogout()}
      />

      <Outlet />
    </TAppSidebar>
  )
}
