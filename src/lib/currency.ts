import { useSyncExternalStore } from "react"
import {
  POINT_OF_SALE_CURRENCIES,
  type PointOfSaleCurrency,
} from "@/types/api"

let currencyCode: PointOfSaleCurrency = "MGA"
const listeners = new Set<() => void>()

export const POINT_OF_SALE_CURRENCY_OPTIONS: {
  value: PointOfSaleCurrency
  label: string
}[] = [
  { value: "MGA", label: "Ariary (MGA)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "USD", label: "Dollar américain (USD)" },
  { value: "GBP", label: "Livre sterling (GBP)" },
  { value: "CAD", label: "Dollar canadien (CAD)" },
  { value: "CHF", label: "Franc suisse (CHF)" },
  { value: "XOF", label: "Franc CFA BCEAO (XOF)" },
  { value: "XAF", label: "Franc CFA BEAC (XAF)" },
  { value: "MUR", label: "Roupie mauricienne (MUR)" },
  { value: "KMF", label: "Franc comorien (KMF)" },
  { value: "ZAR", label: "Rand sud-africain (ZAR)" },
]

export function setCurrencyCode(value: PointOfSaleCurrency): void {
  if (!POINT_OF_SALE_CURRENCIES.includes(value) || value === currencyCode) return
  currencyCode = value
  listeners.forEach((listener) => listener())
}

export function getCurrencyCode(): PointOfSaleCurrency {
  return currencyCode
}

export function useCurrencyUpdates(): void {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getCurrencyCode,
    getCurrencyCode
  )
}

export function formatCurrencyValue(value?: string | number | null): string {
  if (value === undefined || value === null || value === "") return "-"
  const parsed = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(parsed)) return "-"
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(parsed)
}
