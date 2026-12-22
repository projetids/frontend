import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  ArrowLeftIcon,
  FileTextIcon,
  Loader2Icon,
  PrinterIcon,
} from "lucide-react"
import { toast } from "sonner"
import { AtomButton } from "@/components/atoms"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError } from "@/lib/api-client"
import { useCurrencyUpdates } from "@/lib/currency"
import {
  factureVenteSourceLabel,
  factureVenteStatusLabel,
  formatVenteDate,
  formatVenteMoney,
  formatVenteQuantity,
  modePaiementLabel,
} from "@/lib/ventes"
import * as venteService from "@/services/vente.service"
import type { ApiFactureVente, FacturePdfFormat } from "@/types/api"

// Page « Détail d'une facture de vente » (ADMIN) : en-tête de la facture et
// lignes figées à l'émission. Source : GET /ventes/factures/:id.

type LoadState =
  | { status: "loading" }
  | { status: "ready"; facture: ApiFactureVente }
  | { status: "error"; message: string }

export function FactureVenteDetailPage() {
  useCurrencyUpdates()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const factureId = searchParams.get("facture_id") ?? ""
  const [state, setState] = useState<LoadState>({ status: "loading" })

  useEffect(() => {
    if (!factureId) return
    let active = true
    venteService
      .getFactureVente(factureId)
      .then(({ facture }) => {
        if (active) setState({ status: "ready", facture })
      })
      .catch((err: unknown) => {
        if (!active) return
        setState({
          status: "error",
          message:
            err instanceof ApiError
              ? err.details || err.message
              : "Impossible de charger le détail de la facture",
        })
      })
    return () => {
      active = false
    }
  }, [factureId])

  async function handleDownload(
    facture: ApiFactureVente,
    format: FacturePdfFormat
  ) {
    try {
      await venteService.downloadFactureVentePdf(facture, format)
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Impossible de télécharger la facture"
      )
    }
  }

  const effectiveState: LoadState = factureId
    ? state
    : { status: "error", message: "Aucune facture sélectionnée." }
  const facture =
    effectiveState.status === "ready" ? effectiveState.facture : null

  const fields = facture
    ? [
        { label: "Numéro", value: facture.facture_code },
        {
          label: "Date de facture",
          value: formatVenteDate(facture.invoice_date),
        },
        { label: "Client", value: facture.client?.client_name ?? "-" },
        {
          label: "Point de vente",
          value:
            facture.point_of_sale?.point_of_sale_name ??
            facture.point_of_sale_name ??
            "-",
        },
        { label: "Source", value: factureVenteSourceLabel(facture.source) },
        { label: "Statut", value: factureVenteStatusLabel(facture.status) },
        {
          label: "Mode de paiement",
          value: modePaiementLabel(facture.mode_paiement ?? undefined),
        },
        ...(facture.notes ? [{ label: "Notes", value: facture.notes }] : []),
      ]
    : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">
            {facture ? `Facture ${facture.facture_code}` : "Facture de vente"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Détail de la facture et lignes figées à l&apos;émission.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {facture ? (
            <>
              <AtomButton
                variant="outline"
                iconLeft={FileTextIcon}
                onClick={() => void handleDownload(facture, "a4")}
              >
                PDF A4
              </AtomButton>
              <AtomButton
                variant="outline"
                iconLeft={PrinterIcon}
                onClick={() => void handleDownload(facture, "ticket")}
              >
                Ticket PDF
              </AtomButton>
            </>
          ) : null}
          <AtomButton
            variant="outline"
            iconLeft={ArrowLeftIcon}
            onClick={() => navigate("/ventes/factures")}
          >
            Retour aux factures
          </AtomButton>
        </div>
      </div>

      {effectiveState.status === "loading" ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" />
          Chargement…
        </div>
      ) : effectiveState.status === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          {effectiveState.message}
        </p>
      ) : facture ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Informations</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {fields.map((field) => (
                  <div key={field.label} className="grid gap-0.5">
                    <dt className="text-xs text-muted-foreground">
                      {field.label}
                    </dt>
                    <dd className="text-sm font-medium wrap-break-word">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lignes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Désignation</TableHead>
                      <TableHead className="text-right">Quantité</TableHead>
                      <TableHead className="text-right">PU HT</TableHead>
                      <TableHead className="text-right">PU TTC</TableHead>
                      <TableHead className="text-right">TVA</TableHead>
                      <TableHead className="text-right">Montant HT</TableHead>
                      <TableHead className="text-right">Montant TTC</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(facture.lignes ?? []).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="py-10 text-center text-sm text-muted-foreground"
                        >
                          Aucune ligne.
                        </TableCell>
                      </TableRow>
                    ) : (
                      (facture.lignes ?? []).map((ligne) => (
                        <TableRow key={ligne.ligne_id}>
                          <TableCell className="font-mono text-xs">
                            {ligne.article_code}
                          </TableCell>
                          <TableCell className="font-medium">
                            {ligne.designation}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatVenteQuantity(ligne.qty)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatVenteMoney(ligne.unit_price_ht)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatVenteMoney(ligne.unit_price_ttc)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {ligne.tva_rate} %
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatVenteMoney(ligne.montant_ht)}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatVenteMoney(ligne.montant_ttc)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={6}>Totaux</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatVenteMoney(facture.montant_ht)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatVenteMoney(facture.montant_ttc)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell colSpan={7}>dont TVA</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatVenteMoney(facture.montant_tva)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
