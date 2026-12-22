import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TableHead } from "@/components/ui/table"
import { cn } from "@/lib/utils"

/**
 * Tri par date des listes : `DESC` = plus récent d'abord (défaut), `ASC` = plus
 * ancien d'abord. Le tri est appliqué côté serveur (paramètre `sort_order`),
 * il porte donc sur toutes les pages de résultats.
 */
export type DateSortOrder = "ASC" | "DESC"

export const DEFAULT_DATE_SORT: DateSortOrder = "DESC"

function toggle(order: DateSortOrder): DateSortOrder {
  return order === "DESC" ? "ASC" : "DESC"
}

export type MDateSortHeadProps = {
  label?: string
  order: DateSortOrder
  onChange: (order: DateSortOrder) => void
  className?: string
}

/** En-tête de colonne « Date » cliquable : alterne récent / ancien d'abord. */
export function MDateSortHead({
  label = "Date",
  order,
  onChange,
  className,
}: MDateSortHeadProps) {
  const Icon = order === "DESC" ? ArrowDownIcon : ArrowUpIcon
  return (
    <TableHead
      className={className}
      aria-sort={order === "DESC" ? "descending" : "ascending"}
    >
      <button
        type="button"
        onClick={() => onChange(toggle(order))}
        className={cn(
          "inline-flex items-center gap-1 font-medium hover:text-foreground",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        )}
        title={
          order === "DESC"
            ? "Plus récent d'abord (cliquer pour inverser)"
            : "Plus ancien d'abord (cliquer pour inverser)"
        }
      >
        {label}
        <Icon className="size-3.5" />
      </button>
    </TableHead>
  )
}

export type MDateSortSelectProps = {
  value: DateSortOrder
  onChange: (order: DateSortOrder) => void
  disabled?: boolean
  className?: string
}

/** Sélecteur « Plus récent / Plus ancien » pour les barres de filtres. */
export function MDateSortSelect({
  value,
  onChange,
  disabled,
  className,
}: MDateSortSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as DateSortOrder)}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn("w-full sm:w-48", className)}
        aria-label="Trier par date"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="DESC">Plus récent d'abord</SelectItem>
        <SelectItem value="ASC">Plus ancien d'abord</SelectItem>
      </SelectContent>
    </Select>
  )
}
