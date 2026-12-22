import { AtomButton } from "@/components/atoms"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  formatStockDateTime,
  formatStockQuantity,
  shortStockId,
  stockDepotLabel,
} from "@/lib/stocks"
import type { ApiDepotOption, ApiStockBon } from "@/types/api"
import {
  MDateSortHead,
  type DateSortOrder,
} from "@/components/molecules/m-date-sort"

export type OStockBonsTableProps = {
  type: "BON_ENTREE" | "BON_SORTIE"
  bons: ApiStockBon[]
  depots: ApiDepotOption[]
  loading: boolean
  error: string | null
  showPointOfSale?: boolean
  onRetry: () => void
  /** Tri par date côté serveur ; sans `onDateSortChange`, en-tête simple. */
  dateSort?: DateSortOrder
  onDateSortChange?: (order: DateSortOrder) => void
}

export function OStockBonsTable({
  type,
  bons,
  depots,
  loading,
  error,
  showPointOfSale = false,
  onRetry,
  dateSort = "DESC",
  onDateSortChange,
}: OStockBonsTableProps) {
  const columnCount = showPointOfSale ? 6 : 5
  const label = type === "BON_ENTREE" ? "d’entrée" : "de sortie"

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
        <p className="text-sm text-destructive">{error}</p>
        <AtomButton size="sm" variant="outline" onClick={onRetry}>
          Réessayer
        </AtomButton>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Référence</TableHead>
            {onDateSortChange ? (
              <MDateSortHead
                label="Date"
                className="w-44"
                order={dateSort}
                onChange={onDateSortChange}
              />
            ) : (
              <TableHead className="w-44">Date</TableHead>
            )}
            <TableHead>Dépôt</TableHead>
            <TableHead className="text-right">Lignes</TableHead>
            <TableHead className="text-right">Quantité totale</TableHead>
            {showPointOfSale ? <TableHead>Point de vente</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={`stock-bon-skeleton-${index}`}>
                <TableCell colSpan={columnCount}>
                  <Skeleton className="h-8 w-full" />
                </TableCell>
              </TableRow>
            ))
          ) : bons.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columnCount}
                className="py-10 text-center text-sm text-muted-foreground"
              >
                Aucun bon {label} enregistré.
              </TableCell>
            </TableRow>
          ) : (
            bons.map((bon) => {
              const reference = bon.bon_code ?? "Référence indisponible"
              return (
                <TableRow key={bon.bon_id}>
                  <TableCell>
                    <span
                      className="font-mono text-xs font-medium"
                      title={bon.bon_id}
                    >
                      {reference}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {bon.document_date
                      ? new Date(
                          `${bon.document_date}T12:00:00`
                        ).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : formatStockDateTime(
                          bon.movement_date || bon.created_at
                        )}
                  </TableCell>
                  <TableCell className="max-w-56">
                    <span
                      className="block truncate text-sm"
                      title={stockDepotLabel(depots, bon.depot_id)}
                    >
                      {stockDepotLabel(depots, bon.depot_id)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {bon.lines_count}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatStockQuantity(bon.total_qty)}
                  </TableCell>
                  {showPointOfSale ? (
                    <TableCell>
                      <span
                        className="block max-w-40 truncate font-mono text-xs text-muted-foreground"
                        title={bon.point_of_sale_id}
                      >
                        {shortStockId(bon.point_of_sale_id)}
                      </span>
                    </TableCell>
                  ) : null}
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
