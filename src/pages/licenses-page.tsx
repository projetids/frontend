import { useCallback, useEffect, useState } from "react"
import {
  BanIcon,
  CheckIcon,
  Loader2Icon,
  RefreshCwIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/context/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MConfirmDialog } from "@/components/molecules"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import * as licenseService from "@/services/license.service"
import type { ApiLicense } from "@/types/api"

const LICENSE_QUEUE_PAGE_SIZE = 20

function formatDate(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
}

function licenseStatusLabel(status: ApiLicense["status"]) {
  switch (status) {
    case "pending":
      return "En attente"
    case "approved":
      return "Active"
    case "rejected":
      return "Refusée"
    case "revoked":
      return "Révoquée"
    case "expired":
      return "Expirée"
  }
}

function AdminLicenseView() {
  const [license, setLicense] = useState<ApiLicense | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [requesting, setRequesting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const result = await licenseService.getMyLicense()
      setLicense(result.license)
    } catch (error) {
      setLoadError(true)
      toast.error("Impossible de charger votre licence", {
        description:
          error instanceof Error ? error.message : "Erreur inattendue",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  async function handleRequest() {
    setRequesting(true)
    try {
      const result = await licenseService.requestLicense()
      setLicense(result.license)
      toast.success(result.envelope.message)
    } catch (error) {
      toast.error("Demande impossible", {
        description:
          error instanceof Error ? error.message : "Erreur inattendue",
      })
    } finally {
      setRequesting(false)
    }
  }

  const canRequest =
    !license ||
    license.status === "expired" ||
    license.status === "rejected" ||
    license.status === "revoked"

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ma licence d’utilisation</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        {loading ? (
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        ) : loadError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-destructive">
              L’état de la licence n’a pas pu être vérifié.
            </p>
            <Button variant="outline" onClick={() => void load()}>
              <RefreshCwIcon />
              Réessayer
            </Button>
          </div>
        ) : license ? (
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <p>
              <span className="font-medium">Statut :</span>{" "}
              {licenseStatusLabel(license.status)}
            </p>
            <p>
              <span className="font-medium">Demande :</span>{" "}
              {formatDate(license.requested_at)}
            </p>
            {license.reviewed_at ? (
              <p>
                <span className="font-medium">Décision :</span>{" "}
                {formatDate(license.reviewed_at)}
              </p>
            ) : null}
            {license.expires_at ? (
              <p>
                <span className="font-medium">Expiration :</span>{" "}
                {formatDate(license.expires_at)}
              </p>
            ) : null}
            {license.rejection_reason ? (
              <p className="sm:col-span-2">
                <span className="font-medium">Motif du refus :</span>{" "}
                {license.rejection_reason}
              </p>
            ) : null}
            {license.revocation_reason ? (
              <p className="sm:col-span-2">
                <span className="font-medium">Motif de révocation :</span>{" "}
                {license.revocation_reason}
              </p>
            ) : null}
            {license.revoked_at ? (
              <p>
                <span className="font-medium">Révoquée le :</span>{" "}
                {formatDate(license.revoked_at)}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucune demande de licence n’a encore été envoyée.
          </p>
        )}
        {canRequest && !loading && !loadError ? (
          <Button onClick={() => void handleRequest()} disabled={requesting}>
            {requesting ? <Loader2Icon className="animate-spin" /> : null}
            {license ? "Demander une nouvelle licence" : "Demander une licence"}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}

function SuperadminLicenseQueue() {
  const [licenses, setLicenses] = useState<ApiLicense[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [decisionId, setDecisionId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [revokeTarget, setRevokeTarget] = useState<ApiLicense | null>(null)
  const [revocationReason, setRevocationReason] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const result = await licenseService.getLicenses(
        page,
        LICENSE_QUEUE_PAGE_SIZE
      )
      setLicenses(result.licenses)
      setTotal(result.meta.total)
    } catch (error) {
      setLoadError(true)
      toast.error("Impossible de charger les licences", {
        description:
          error instanceof Error ? error.message : "Erreur inattendue",
      })
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  async function decide(license: ApiLicense, action: "approve" | "reject") {
    setDecisionId(license.license_id)
    try {
      const result =
        action === "approve"
          ? await licenseService.approveLicense(license.license_id)
          : await licenseService.rejectLicense(license.license_id)
      toast.success(result.envelope.message)
      setLicenses((current) =>
        current.map((item) =>
          item.license_id === license.license_id ? result.license : item
        )
      )
    } catch (error) {
      toast.error("Décision impossible", {
        description:
          error instanceof Error ? error.message : "Erreur inattendue",
      })
    } finally {
      setDecisionId(null)
    }
  }

  async function revoke() {
    if (!revokeTarget) return
    setDecisionId(revokeTarget.license_id)
    try {
      const result = await licenseService.revokeLicense(
        revokeTarget.license_id,
        revocationReason.trim() || undefined
      )
      setLicenses((current) =>
        current.map((item) =>
          item.license_id === revokeTarget.license_id ? result.license : item
        )
      )
      toast.success(result.envelope.message)
      setRevokeTarget(null)
      setRevocationReason("")
    } catch (error) {
      toast.error("Révocation impossible", {
        description:
          error instanceof Error ? error.message : "Erreur inattendue",
      })
    } finally {
      setDecisionId(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gestion des licences</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-destructive">
              La liste des licences n’a pas pu être chargée.
            </p>
            <Button variant="outline" onClick={() => void load()}>
              <RefreshCwIcon />
              Réessayer
            </Button>
          </div>
        ) : licenses.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Aucune licence à afficher.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Administrateur</TableHead>
                <TableHead>Point(s) de vente</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Demande / décision</TableHead>
                <TableHead>Expiration / révocation</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {licenses.map((license) => (
                <TableRow key={license.license_id}>
                  <TableCell>
                    <div className="font-medium">
                      {license.admin?.user_name ?? "Administrateur introuvable"}
                    </div>
                    <div className="text-muted-foreground">
                      {license.admin?.user_mail}
                    </div>
                  </TableCell>
                  <TableCell>
                    {license.admin?.point_of_sales?.length
                      ? license.admin.point_of_sales
                          .map((pointOfSale) => pointOfSale.name)
                          .join(", ")
                      : "Non renseigné"}
                  </TableCell>
                  <TableCell>{licenseStatusLabel(license.status)}</TableCell>
                  <TableCell>
                    <div>Demande : {formatDate(license.requested_at)}</div>
                    {license.reviewed_at ? (
                      <div>Décision : {formatDate(license.reviewed_at)}</div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {license.expires_at ? (
                      <div>Expiration : {formatDate(license.expires_at)}</div>
                    ) : null}
                    {license.revoked_at ? (
                      <div>Révocation : {formatDate(license.revoked_at)}</div>
                    ) : null}
                    {license.revocation_reason ? (
                      <div className="text-muted-foreground">
                        {license.revocation_reason}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      {license.status === "pending" ? (
                        <>
                          <Button
                            size="sm"
                            disabled={decisionId !== null}
                            onClick={() => void decide(license, "approve")}
                          >
                            {decisionId === license.license_id ? (
                              <Loader2Icon className="animate-spin" />
                            ) : (
                              <CheckIcon />
                            )}
                            Approuver
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={decisionId !== null}
                            onClick={() => void decide(license, "reject")}
                          >
                            <XIcon />
                            Refuser
                          </Button>
                        </>
                      ) : null}
                      {license.status === "approved" ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={decisionId !== null}
                          onClick={() => {
                            setRevocationReason("")
                            setRevokeTarget(license)
                          }}
                        >
                          <BanIcon />
                          Révoquer
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {!loading && !loadError && total > 0 ? (
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Page {page} sur{" "}
              {Math.max(1, Math.ceil(total / LICENSE_QUEUE_PAGE_SIZE))}
              {" · "}
              {total} licence(s)
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Précédent
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= Math.ceil(total / LICENSE_QUEUE_PAGE_SIZE)}
                onClick={() => setPage((current) => current + 1)}
              >
                Suivant
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
      <MConfirmDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open && decisionId === null) setRevokeTarget(null)
        }}
        title="Révoquer cette licence ?"
        description="L’accès aux opérations sera retiré immédiatement. Cette action ne peut pas être annulée."
        confirmLabel="Révoquer"
        destructive
        confirmDisabled={decisionId !== null}
        onConfirm={() => void revoke()}
      >
        <div className="grid gap-2">
          <label
            htmlFor="license-revocation-reason"
            className="text-sm font-medium"
          >
            Motif (facultatif)
          </label>
          <Input
            id="license-revocation-reason"
            maxLength={500}
            value={revocationReason}
            onChange={(event) => setRevocationReason(event.target.value)}
          />
        </div>
      </MConfirmDialog>
    </Card>
  )
}

export function LicensesPage() {
  const { user } = useAuth()

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">Licences</h1>
      {user?.role === "superadmin" ? (
        <SuperadminLicenseQueue />
      ) : (
        <AdminLicenseView />
      )}
    </div>
  )
}
