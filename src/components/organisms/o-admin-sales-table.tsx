import { CheckIcon, EyeIcon } from "lucide-react"
import { AtomButton } from "@/components/atoms"
import { MPagination } from "@/components/molecules"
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
  clientVenteLabel,
  formatVenteDateTime,
  formatVenteMoney,
  shortVenteId,
} from "@/lib/ventes"
import type { ApiClientOption, ApiVenteComptant } from "@/types/api"

const CASH_PAYMENT_COLUMN = {
  key: "ESPECES",
  label: "Espèces",
  matches: (sale: ApiVenteComptant) => sale.mode_paiement === "ESPECES",
}

const MOBILE_PAYMENT_COLUMNS: {
  key: string
  label: string
  matches: (sale: ApiVenteComptant) => boolean
}[] = [
  {
    key: "MVOLA",
    label: "Mvola",
    matches: (sale) => sale.mobile_money_provider === "MVOLA",
  },
  {
    key: "AIRTEL_MONEY",
    label: "Airtel Money",
    matches: (sale) => sale.mobile_money_provider === "AIRTEL_MONEY",
  },
  {
    key: "ORANGE_MONEY",
    label: "Orange Money",
    matches: (sale) => sale.mobile_money_provider === "ORANGE_MONEY",
  },
]

const TABLE_COLUMN_COUNT = 5 + 1 + MOBILE_PAYMENT_COLUMNS.length + 3

function TableIndicator({
  checked,
  label,
}: {
  checked: boolean
  label: string
}) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`mx-auto flex size-4 items-center justify-center rounded-[3px] border ${
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-transparent"
      }`}
    >
      {checked ? <CheckIcon className="size-3" /> : null}
    </span>
  )
}

export type OAdminSalesTableProps = {
  sales: ApiVenteComptant[]
  clients: ApiClientOption[]
  pointOfSaleNames: Record<string, string>
  page: number
  limit: number
  total: number
  loading: boolean
  error: string | null
  onView: (sale: ApiVenteComptant) => void
  onRetry: () => void
  onPageChange: (page: number) => void
}

export function OAdminSalesTable({
  sales,
  clients,
  pointOfSaleNames,
  page,
  limit,
  total,
  loading,
  error,
  onView,
  onRetry,
  onPageChange,
}: OAdminSalesTableProps) {
  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-5">
        <p className="text-sm text-destructive">{error}</p>
        <AtomButton
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={onRetry}
        >
          Réessayer
        </AtomButton>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <Table className="min-w-280" showRowDetails={false}>
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">Point de vente</TableHead>
                <TableHead className="w-36">N° document</TableHead>
                <TableHead className="w-36">Date</TableHead>
                <TableHead className="w-48">Nom du client</TableHead>
                <TableHead className="w-32 text-right">Montant</TableHead>
                <TableHead className="w-20 px-1 text-center text-xs whitespace-normal">
                  {CASH_PAYMENT_COLUMN.label}
                </TableHead>
                <TableHead className="w-20 text-center">Annulé</TableHead>
                <TableHead className="w-20 text-center">Offert</TableHead>
                {MOBILE_PAYMENT_COLUMNS.map((column) => (
                  <TableHead
                    key={column.key}
                    className="w-20 px-1 text-center text-xs whitespace-normal"
                  >
                    {column.label}
                  </TableHead>
                ))}
                <TableHead className="w-16 text-right">Détail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`sales-skeleton-${index}`}>
                    <TableCell colSpan={TABLE_COLUMN_COUNT}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : sales.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={TABLE_COLUMN_COUNT}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    Aucune vente ne correspond à cette période.
                  </TableCell>
                </TableRow>
              ) : (
                sales.map((sale) => {
                  const pointOfSale =
                    pointOfSaleNames[sale.point_of_sale_id] ??
                    shortVenteId(sale.point_of_sale_id)
                  const client = clientVenteLabel(clients, sale.client_id)

                  return (
                    <TableRow key={sale.vente_id}>
                      <TableCell className="max-w-40">
                        <span
                          className="block truncate font-medium"
                          title={pointOfSale}
                        >
                          {pointOfSale}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className="block truncate font-mono text-xs"
                          title={sale.vente_code}
                        >
                          {sale.vente_code}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {formatVenteDateTime(sale.created_at)}
                      </TableCell>
                      <TableCell className="max-w-56">
                        <span className="block truncate" title={client}>
                          {client}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatVenteMoney(sale.montant_ttc)}
                      </TableCell>
                      <TableCell className="text-center">
                        <TableIndicator
                          checked={CASH_PAYMENT_COLUMN.matches(sale)}
                          label={`Espèces: ${CASH_PAYMENT_COLUMN.matches(sale) ? "oui" : "non"}`}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <TableIndicator
                          checked={sale.status === "ANNULEE"}
                          label={`Annulé: ${sale.status === "ANNULEE" ? "oui" : "non"}`}
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <TableIndicator
                          checked={sale.offert}
                          label={`Offert: ${sale.offert ? "oui" : "non"}`}
                        />
                      </TableCell>
                      {MOBILE_PAYMENT_COLUMNS.map((column) => {
                        const checked = column.matches(sale)
                        return (
                          <TableCell key={column.key} className="text-center">
                            <TableIndicator
                              checked={checked}
                              label={`${column.label}: ${checked ? "oui" : "non"}`}
                            />
                          </TableCell>
                        )
                      })}
                      <TableCell className="text-right">
                        <AtomButton
                          size="icon-sm"
                          variant="ghost"
                          iconLeft={EyeIcon}
                          aria-label={`Voir le détail de ${sale.vente_code}`}
                          title="Voir le détail"
                          onClick={() => onView(sale)}
                        >
                          <span className="sr-only">Voir le détail</span>
                        </AtomButton>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <MPagination
        page={page}
        limit={limit}
        total={total}
        disabled={loading}
        onPageChange={onPageChange}
      />
    </div>
  )
}
