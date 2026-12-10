import { useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { MConfirmDialog } from "@/components/molecules"
import { TAppSidebar } from "@/components/templates/t-app-sidebar"
import type { TAppSidebarItem } from "@/components/templates/t-app-sidebar"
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
  function filterItem(item: TAppSidebarItem): TAppSidebarItem | null {
    const roleAllowed =
      !item.roles || (user ? item.roles.includes(user.role) : false)
    if (!roleAllowed) return null
    const permissionAllowed =
      !item.permissions?.length ||
      (item.requireAllPermissions
        ? hasAllPermissions(item.permissions)
        : hasAnyPermission(item.permissions))
    if (!permissionAllowed) return null

    const children = item.children
      ?.map(filterItem)
      .filter((child): child is TAppSidebarItem => child !== null)
    if (item.children && !children?.length) return null
    return item.children ? { ...item, children } : item
  }

  const navigationForRole =
    user?.role === "admin"
      ? appNavigation.filter((group) => group.label !== "Pilotage")
      : appNavigation

  const groups = navigationForRole
    .map((group) => ({
      ...group,
      items: group.items.map(filterItem).filter((item) => item !== null),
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
