import { Navigate, Outlet, useLocation, useMatches } from "react-router-dom"
import { useAuth } from "@/context/auth-context"
import { usePermissions } from "@/context/permissions-context"
import { AtomIcon } from "@/components/atoms"
import { getNavigationForRole, isSidebarRoute } from "@/lib/navigation"
import { NotFoundPage } from "@/pages/not-found-page"
import type { ApiRole } from "@/types/api"

/** `handle` déclaré sur les routes pour restreindre l'accès par rôle/flags. */
export type ProtectedRouteHandle = {
  roles?: ApiRole[]
  /** Codes POS requis (au moins un, sauf `requireAllPermissions`). */
  permissions?: string[]
  requireAllPermissions?: boolean
  /** Entrée de menu parente d'une page de détail absente du menu. */
  menuPath?: string
}

/**
 * Garde les routes protégées tant que la session et les flags POS sont restaurés.
 * Pendant la vérification du refresh_token (au chargement), on sépare l'UI pour
 * éviter un flash de redirection vers /login.
 *
 * Le `handle` le plus proche restreint ensuite la route au rôle courant
 * (docs/auth.md §5) et/ou aux autorisations POS de l'utilisateur (api2).
 */
export function ProtectedRoute() {
  const { status, user } = useAuth()
  const {
    loading: permissionsLoading,
    hasAllPermissions,
    hasAnyPermission,
  } = usePermissions()
  const location = useLocation()
  const matches = useMatches()

  if (
    status === "loading" ||
    (status === "authenticated" && permissionsLoading)
  ) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <AtomIcon
          name="layers"
          className="size-6 animate-pulse text-muted-foreground"
        />
      </div>
    )
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (user && location.pathname !== "/") {
    const navigation = getNavigationForRole(
      user.role,
      (permissions, requireAll) =>
        requireAll
          ? hasAllPermissions(permissions)
          : hasAnyPermission(permissions)
    )
    // Une page de détail est accessible si son entrée de menu parente l'est.
    const menuPath = matches
      .map(
        (match) => (match.handle as ProtectedRouteHandle | undefined)?.menuPath
      )
      .find(Boolean)
    if (
      !isSidebarRoute(
        navigation,
        menuPath ?? location.pathname,
        location.search
      )
    ) {
      return <NotFoundPage />
    }
  }

  const handle = matches.reduce<ProtectedRouteHandle | undefined>(
    (acc, match) => {
      const current = match.handle as ProtectedRouteHandle | undefined
      return {
        roles: current?.roles ?? acc?.roles,
        permissions: current?.permissions ?? acc?.permissions,
        requireAllPermissions:
          current?.requireAllPermissions ?? acc?.requireAllPermissions,
      }
    },
    undefined
  )
  const allowedRoles = handle?.roles

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/profile" replace />
  }

  const requiredPermissions = handle?.permissions
  if (requiredPermissions?.length) {
    const allowed = handle?.requireAllPermissions
      ? hasAllPermissions(requiredPermissions)
      : hasAnyPermission(requiredPermissions)
    if (!allowed) return <Navigate to="/profile" replace />
  }

  // Le changement du mot de passe temporaire est facultatif : on n'impose plus
  // la redirection vers /profile, l'utilisateur peut accéder aux autres écrans.
  // Un rappel reste affiché sur la page de profil.

  return <Outlet />
}
