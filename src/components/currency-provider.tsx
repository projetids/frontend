import { useEffect, type ReactNode } from "react"
import { toast } from "sonner"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api-client"
import { setCurrencyCode } from "@/lib/currency"
import * as pointOfSaleService from "@/services/point-of-sale.service"

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()

  useEffect(() => {
    if (status === "loading") return
    setCurrencyCode("MGA")
    if (!user || (user.role !== "admin" && user.role !== "cashier")) return

    let active = true
    pointOfSaleService
      .getMyPointOfSaleSettings()
      .then(({ settings }) => {
        if (active) setCurrencyCode(settings.currency_code)
      })
      .catch((error: unknown) => {
        if (!active) return
        toast.error("Devise du point de vente indisponible", {
          description:
            error instanceof ApiError
              ? error.details || error.message
              : "Impossible de charger les réglages du point de vente.",
        })
      })

    return () => {
      active = false
    }
  }, [status, user])

  return children
}
