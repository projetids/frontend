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
  ventePaymentLabel,
} from "@/lib/ventes"
import type { ApiClientOption, ApiVenteComptant } from "@/types/api"

const CHECKBOX_PAYMENT_COLUMNS: {
  key: string
  label: string
  matches: (sale: ApiVenteComptant) => boolean
}[] = [
  {
    key: "ESPECES",
    label: "Espèces",
    matches: (sale) => sale.mode_paiement === "ESPECES",
  },
  {
    key: "MOBILE_MONEY",
    label: "Mobile Money",
    matches: (sale) =>
      sale.mode_paiement === "MOBILE_MONEY" && !sale.mobile_money_provider,
  },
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
  {
    key: "CARTE",
    label: "Carte bancaire",
    matches: (sale) => sale.mode_paiement === "CARTE",
  },
  {
    key: "VIREMENT",
    label: "Virement",
    matches: (sale) => sale.mode_paiement === "VIREMENT",
  },
  {
    key: "CHEQUE",
    label: "Chèque",
    matches: (sale) => sale.mode_paiement === "CHEQUE",
  },
  {
    key: "DEVISES",
    label: "Devises",
    matches: (sale) => sale.mode_paiement === "DEVISES",
  },
  {
    key: "COMPTE",
    label: "En compte",
    matches: (sale) => sale.mode_paiement === "COMPTE",
  },
  {
    key: "AUTRE",
    label: "Autre",
    matches: (sale) => sale.mode_paiement === "AUTRE",
  },
]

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
      aria-label={`${label} : ${checked ? "oui" : "non"}`}
      title={`${label} : ${checked ? "oui" : "non"}`}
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

type PaymentDisplay = "label" | "checkboxes"

export type OAdminSalesTableProps = {
  sales: ApiVenteComptant[]
  clients: ApiClientOption[]
  pointOfSaleNames: Record<string, string>
  page: number
  limit: number
  total: number
  loading: boolean
  error: string | null
  paymentDisplay?: PaymentDisplay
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
  paymentDisplay = "label",
  onView,
  onRetry,
  onPageChange,
}: OAdminSalesTableProps) {
  const paymentColumns =
    paymentDisplay === "checkboxes" ? CHECKBOX_PAYMENT_COLUMNS : null
  const tableColumnCount = 6 + (paymentColumns?.length ?? 1)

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
          <Table
            className={paymentColumns ? "min-w-375" : "min-w-280"}
            showRowDetails={false}
          >
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">Point de vente</TableHead>
                <TableHead className="w-36">N° facture</TableHead>
                <TableHead className="w-36">Date</TableHead>
                <TableHead className="w-48">Nom du client</TableHead>
                <TableHead className="w-32 text-right">Montant</TableHead>
                {paymentColumns ? (
                  paymentColumns.map((column) => (
                    <TableHead
                      key={column.key}
                      className="w-20 px-1 text-center text-xs whitespace-normal"
                    >
                      {column.label}
                    </TableHead>
                  ))
                ) : (
                  <TableHead className="w-36">Mode de paiement</TableHead>
                )}
                <TableHead className="w-16 text-right">Détail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={`sales-skeleton-${index}`}>
                    <TableCell colSpan={tableColumnCount}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : sales.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={tableColumnCount}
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
                      <TableCell className="max-w-40 px-2 py-1">
                        <span
                          className="block truncate font-medium"
                          title={pointOfSale}
                        >
                          {pointOfSale}
                        </span>
                      </TableCell>
                      <TableCell className="px-2 py-1">
                        <span
                          className="block truncate font-mono text-xs"
                          title={sale.vente_code}
                        >
                          {sale.vente_code}
                        </span>
                      </TableCell>
                      <TableCell className="px-2 py-1 text-xs whitespace-nowrap text-muted-foreground">
                        {formatVenteDateTime(sale.created_at)}
                      </TableCell>
                      <TableCell className="max-w-56 px-2 py-1">
                        <span className="block truncate" title={client}>
                          {client}
                        </span>
                      </TableCell>
                      <TableCell className="px-2 py-1 text-right font-medium tabular-nums">
                        {formatVenteMoney(sale.montant_ttc)}
                      </TableCell>
                      {paymentColumns ? (
                        paymentColumns.map((column) => (
                          <TableCell
                            key={column.key}
                            className="px-2 py-1 text-center"
                          >
                            <TableIndicator
                              checked={column.matches(sale)}
                              label={column.label}
                            />
                          </TableCell>
                        ))
                      ) : (
                        <TableCell className="px-2 py-1 text-sm">
                          {ventePaymentLabel({
                            offert: sale.offert,
                            mode: sale.mode_paiement,
                            provider: sale.mobile_money_provider,
                          })}
                        </TableCell>
                      )}
                      <TableCell className="px-2 py-1 text-right">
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
