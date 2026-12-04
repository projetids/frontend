import { useCallback, useEffect, useRef, useState } from "react"
import { FileDownIcon, RefreshCwIcon } from "lucide-react"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MPagination } from "@/components/molecules"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError } from "@/lib/api-client"
import {
  factureVenteStatusLabel,
  formatVenteDateTime,
  formatVenteMoney,
} from "@/lib/ventes"
import * as venteService from "@/services/vente.service"
import type { ApiFactureVente } from "@/types/api"

const PAGE_SIZE = 20

function localBusinessDate(): string {
  const date = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function OCashierDailyInvoices() {
  const [factures, setFactures] = useState<ApiFactureVente[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [invoiceDate, setInvoiceDate] = useState(localBusinessDate())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    const date = localBusinessDate()
    setInvoiceDate(date)
    try {
      const result = await venteService.listFacturesVente({
        source: "COMPTANT",
        date_from: date,
        date_to: date,
        page,
        limit: PAGE_SIZE,
      })
      if (requestId !== requestIdRef.current) return
      setFactures(result.factures)
      setTotal(result.meta.total)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setFactures([])
      setTotal(0)
      setError(
        err instanceof ApiError
          ? err.details || err.message
          : "Impossible de charger les factures du jour."
      )
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void load()
    return () => {
      requestIdRef.current += 1
    }
  }, [load])

  async function download(facture: ApiFactureVente) {
    try {
      await venteService.downloadFactureVentePdf(facture)
      toast.success(`Facture ${facture.facture_code} téléchargée`)
    } catch (err) {
      toast.error("Téléchargement impossible", {
        description:
          err instanceof ApiError ? err.details || err.message : "Erreur inattendue",
      })
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Factures de la journée</CardTitle>
        <CardDescription>
          Vos factures de ventes au comptant du {invoiceDate}.
        </CardDescription>
        <CardAction>
          <AtomButton
            size="sm"
            variant="ghost"
            iconLeft={RefreshCwIcon}
            onClick={() => {
              if (page !== 1) setPage(1)
              else void load()
            }}
            disabled={loading}
          >
            Actualiser
          </AtomButton>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <AtomButton size="sm" variant="outline" onClick={() => void load()}>
              Réessayer
            </AtomButton>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Facture</TableHead>
                  <TableHead>Date et heure</TableHead>
                  <TableHead className="text-right">Total TTC</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="w-28 text-right">Document</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={`invoice-skeleton-${index}`}>
                      <TableCell colSpan={5}>
                        <Skeleton className="h-8 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : factures.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      Aucune facture de vente au comptant pour cette journée.
                    </TableCell>
                  </TableRow>
                ) : (
                  factures.map((facture) => (
                    <TableRow key={facture.facture_id}>
                      <TableCell className="font-medium">
                        {facture.facture_code}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatVenteDateTime(
                          facture.created_at ?? facture.invoice_date
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatVenteMoney(facture.montant_ttc)}
                      </TableCell>
                      <TableCell>
                        <AtomBadge
                          variant={
                            facture.status === "VALIDEE"
                              ? "secondary"
                              : "destructive"
                          }
                        >
                          {factureVenteStatusLabel(facture.status)}
                        </AtomBadge>
                      </TableCell>
                      <TableCell className="text-right">
                        <AtomButton
                          size="sm"
                          variant="outline"
                          iconLeft={FileDownIcon}
                          onClick={() => void download(facture)}
                        >
                          PDF
                        </AtomButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
        {!error ? (
          <MPagination
            page={page}
            limit={PAGE_SIZE}
            total={total}
            disabled={loading}
            onPageChange={setPage}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}
