import { useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { MConfirmDialog } from "@/components/molecules"
import { TAppSidebar } from "@/components/templates/t-app-sidebar"
import { useAuth } from "@/context/auth-context"
import { usePermissions } from "@/context/permissions-context"
import { appNavigation } from "@/lib/navigation"
import { roleLabel } from "@/lib/roles"

// Enveloppe commune des routes protégées : barre latérale, déconnexion
// confirmée et zone de contenu des pages (Outlet). Tous les rôles y accèdent.

export function TAuthenticatedLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const { hasAllPermissions, hasAnyPermission } = usePermissions()
  const [confirmLogout, setConfirmLogout] = useState(false)

  // Les entrées marquées `roles` ne sont visibles que pour ces rôles.
  const groups = appNavigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const roleAllowed =
          !item.roles || (user ? item.roles.includes(user.role) : false)
        if (!roleAllowed) return false
        if (!item.permissions?.length) return true
        return item.requireAllPermissions
          ? hasAllPermissions(item.permissions)
          : hasAnyPermission(item.permissions)
      }),
    }))
    .filter((group) => group.items.length > 0)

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

  // L'accueil caissier est un menu dédié : il ne doit pas être encombré par
  // les entrées du back office et du compte présentes dans la barre latérale.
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
        description="Votre session sera fermée sur cet appareil. Voulez-vous continuer ?"
        confirmLabel="Se déconnecter"
        destructive
        onConfirm={() => void handleLogout()}
      />

      <Outlet />
    </TAppSidebar>
  )
}
