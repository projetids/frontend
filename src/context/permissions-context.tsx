import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api-client"
import * as permissionService from "@/services/permission.service"

// Flags POS de l'utilisateur connecté. Source principale : GET /users/:id/permissions
// (api2). Les caissiers n'ont pas accès à cette route côté backend : on replie
// alors sur GET /auth/profile/permissions, qui renvoie les mêmes flags effectifs.
// SUPERADMIN conserve le bypass backend (`superadminBypass`) côté UI, sauf A42 :
// cette dérogation de stock doit être activée explicitement sur son compte.

type PermissionsContextValue = {
  flags: Record<string, boolean>
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  hasPermission: (code: string) => boolean
  hasAllPermissions: (codes: string[]) => boolean
  hasAnyPermission: (codes: string[]) => boolean
}

const PermissionsContext = createContext<PermissionsContextValue | null>(null)

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const userId = user?.user_id
  const role = user?.role
  const cancelledRef = useRef(false)
  const [flags, setFlags] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!userId) {
      setFlags({})
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)
    try {
      let effective: Record<string, boolean>
      try {
        const { permissions } = await permissionService.getUserPermissions(userId)
        effective = permissions.flags ?? {}
      } catch (err) {
        // Un caissier ne peut pas lire les flags d'un utilisateur via api2 :
        // le endpoint profile est autorisé pour son propre compte.
        const canFallback = role === "cashier" || (err instanceof ApiError && err.status === 403)
        if (!canFallback) throw err
        const { permissions } = await permissionService.getProfilePermissions()
        effective = permissions.flags ?? {}
      }
      if (!cancelledRef.current) setFlags(effective)
    } catch (err) {
      if (!cancelledRef.current) {
        setFlags({})
        setError(
          err instanceof ApiError
            ? err.details || err.message
            : "Permissions indisponibles."
        )
      }
    } finally {
      if (!cancelledRef.current) setLoading(false)
    }
  }, [role, userId])

  useEffect(() => {
    cancelledRef.current = false
    // Les mises à jour d'état sont différées pour éviter les cascades de rendus
    // (le provider est monté avant toute la navigation).
    if (status === "authenticated" && userId) {
      queueMicrotask(() => {
        if (!cancelledRef.current) void refresh()
      })
    } else {
      queueMicrotask(() => {
        if (!cancelledRef.current) {
          setFlags({})
          setLoading(false)
          setError(null)
        }
      })
    }
    return () => {
      cancelledRef.current = true
    }
  }, [status, userId, refresh])

  const hasPermission = useCallback(
    (code: string) => {
      // A42 est une option explicite du compte, même pour SUPERADMIN.
      return code === "A42"
        ? flags[code] === true
        : role === "superadmin" || flags[code] === true
    },
    [flags, role]
  )

  const hasAllPermissions = useCallback(
    (codes: string[]) => codes.every((code) => hasPermission(code)),
    [hasPermission]
  )

  const hasAnyPermission = useCallback(
    (codes: string[]) => codes.some((code) => hasPermission(code)),
    [hasPermission]
  )

  const value = useMemo<PermissionsContextValue>(
    () => ({
      flags,
      loading,
      error,
      refresh,
      hasPermission,
      hasAllPermissions,
      hasAnyPermission,
    }),
    [
      flags,
      loading,
      error,
      refresh,
      hasPermission,
      hasAllPermissions,
      hasAnyPermission,
    ]
  )

  return (
    <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>
  )
}

export function usePermissions(): PermissionsContextValue {
  const context = useContext(PermissionsContext)
  if (!context) {
    throw new Error(
      "usePermissions doit être utilisé dans un <PermissionsProvider>."
    )
  }
  return context
}
