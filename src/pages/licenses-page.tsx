import { useCallback, useEffect, useState } from "react"
import { CheckIcon, Loader2Icon, RefreshCwIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/context/auth-context"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
    !license || license.status === "expired" || license.status === "rejected"

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ma licence d’utilisation</CardTitle>
        <CardDescription>
          Une licence approuvée donne accès aux opérations du point de vente
          pendant 12 mois.
        </CardDescription>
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
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Aucune demande de licence n’a encore été envoyée.
          </p>
        )}
        {canRequest && !loading && !loadError ? (
          <Button onClick={() => void handleRequest()} disabled={requesting}>
            {requesting ? (
              <Loader2Icon className="animate-spin" />
            ) : null}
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

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const result = await licenseService.getPendingLicenses(
        page,
        LICENSE_QUEUE_PAGE_SIZE
      )
      setLicenses(result.licenses)
      setTotal(result.meta.total)
    } catch (error) {
      setLoadError(true)
      toast.error("Impossible de charger les demandes de licence", {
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
      const remaining = licenses.filter(
        (item) => item.license_id !== license.license_id
      )
      setLicenses(remaining)
      setTotal((current) => Math.max(0, current - 1))
      if (remaining.length === 0 && page > 1) setPage((current) => current - 1)
    } catch (error) {
      toast.error("Décision impossible", {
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
        <CardTitle>Demandes de licence</CardTitle>
        <CardDescription>
          L’approbation active la licence pour 12 mois à compter de la décision.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-destructive">
              La file des demandes n’a pas pu être chargée.
            </p>
            <Button variant="outline" onClick={() => void load()}>
              <RefreshCwIcon />
              Réessayer
            </Button>
          </div>
        ) : licenses.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Aucune demande en attente.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Administrateur</TableHead>
                <TableHead>Point(s) de vente</TableHead>
                <TableHead>Demandée le</TableHead>
                <TableHead className="text-right">Décision</TableHead>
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
                  <TableCell>{formatDate(license.requested_at)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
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
              {total} demande(s)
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
