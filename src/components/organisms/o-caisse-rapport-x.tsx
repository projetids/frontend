import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrencyValue } from "@/lib/currency"
import type { ApiCaisseRapportX } from "@/types/api"

// Contenu du « X de caisse » : CA par famille de la session ouverte, puis
// répartition (annulations, offerts, Mobile Money, autres modes) et espèces.
// Utilisé par la fenêtre de la page Caisse et par la page dédiée.

export type OCaisseRapportXProps = {
  rapport: ApiCaisseRapportX
}

export function OCaisseRapportX({ rapport }: OCaisseRapportXProps) {
  const lines: [string, string | undefined][] = [
    ["Total des ventes", rapport.total_ventes],
    ["Annulation", rapport.annulation],
    ["Offert", rapport.offert],
    ["MVola", rapport.mvola],
    ["Airtel Money", rapport.airtel_money],
    ["Orange Money", rapport.orange_money],
    ["EXTRA", rapport.extra],
    ["Net caisse (Espèces)", rapport.net_caisse_especes],
  ]
  const especes: [string, string | undefined][] = [
    ["Fond de caisse", rapport.fond_ouverture],
    ["Entrées d'espèces", rapport.entrees_especes],
    ["Sorties d'espèces", rapport.sorties_especes],
  ]

  return (
    <div className="grid gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Famille</TableHead>
            <TableHead className="text-right">Montant</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rapport.familles.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={2}
                className="py-6 text-center text-sm text-muted-foreground"
              >
                Aucune vente validée.
              </TableCell>
            </TableRow>
          ) : (
            rapport.familles.map((f) => (
              <TableRow key={`${f.famille_id ?? "none"}-${f.famille}`}>
                <TableCell>{f.famille}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrencyValue(f.montant)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <div className="grid gap-1.5 text-sm">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <span>{label}</span>
            <span className="tabular-nums">{formatCurrencyValue(value)}</span>
          </div>
        ))}
      </div>
      {rapport.solde_theorique_especes !== undefined ? (
        <div className="grid gap-1.5 border-t pt-3 text-sm">
          {especes.map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <span>{label}</span>
              <span className="tabular-nums">{formatCurrencyValue(value)}</span>
            </div>
          ))}
          <div className="flex justify-between font-semibold">
            <span>Espèces théoriques du tiroir</span>
            <span className="tabular-nums">
              {formatCurrencyValue(rapport.solde_theorique_especes)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
