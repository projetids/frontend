import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MConfirmDialog } from "@/components/molecules"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api-client"
import { roleLabel, statusLabel } from "@/lib/roles"
import { listPointOfSaleOptions } from "@/services/point-of-sale.service"
import * as authService from "@/services/auth.service"
import type { ApiUser } from "@/types/api"

const SORT_OPTIONS = [
  { value: "created_at", label: "Date de création" },
  { value: "user_name", label: "Nom" },
  { value: "user_mail", label: "E-mail" },
  { value: "role", label: "Rôle" },
] as const

const STATUS_FILTERS = [
  { value: "all", label: "Tous les statuts" },
  { value: "pending", label: "En attente" },
  { value: "active", label: "Actifs" },
  { value: "rejected", label: "Rejetés" },
] as const

type Confirmation = {
  action: "validate" | "reactivate"
  account: ApiUser
}

export function UsersPage({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth()
  const isSuperadmin = user?.role === "superadmin"
  const canManageAccount = (account: ApiUser) =>
    isSuperadmin ? account.role === "admin" : account.role === "cashier"

  const [users, setUsers] = useState<ApiUser[]>([])
  const [pointOfSaleNames, setPointOfSaleNames] = useState<
    Record<string, string>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sortBy, setSortBy] =
    useState<(typeof SORT_OPTIONS)[number]["value"]>("created_at")
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [reloadKey, setReloadKey] = useState(0)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(handle)
  }, [search])

  useEffect(() => {
    let cancelled = false
    const loadPointOfSaleNames = user?.role === "superadmin"
      ? listPointOfSaleOptions().then(({ options }) => options)
      : user?.role === "admin"
        ? authService.getCashierPointOfSales().then(({ pointsOfSale }) => pointsOfSale)
        : Promise.resolve([])

    void loadPointOfSaleNames
      .then((options) => {
        if (!cancelled) {
          setPointOfSaleNames(
            Object.fromEntries(
              options.map((pointOfSale) => [pointOfSale.id, pointOfSale.name]),
            ),
          )
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [user?.role])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const query: Record<string, unknown> = {
          page,
          limit,
          sort_by: sortBy,
          sort_order: sortOrder,
        }
        if (debouncedSearch) query.search = debouncedSearch
        const { users: list, envelope } = await authService.getUsers(
          query as Parameters<typeof authService.getUsers>[0],
        )
        if (cancelled) return
        const filtered =
          statusFilter === "all"
            ? list
            : list.filter((u) => u.user_status === statusFilter)
        setUsers(filtered)
        setTotal(envelope.meta?.total ?? list.length)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.details || err.message
            : "Impossible de charger les utilisateurs.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [page, limit, debouncedSearch, sortBy, sortOrder, statusFilter, reloadKey])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }, [])

  async function handleConfirm() {
    if (!confirmation) return
    const { action, account } = confirmation
    try {
      const response =
        action === "validate"
          ? isSuperadmin
            ? await authService.validateAdmin(account.user_id)
            : await authService.validateCaisier(account.user_id)
          : isSuperadmin
            ? await authService.reactivateAdmin(account.user_id)
            : await authService.reactivateCaisier(account.user_id)
      toast.success(response.envelope.message)
      setConfirmation(null)
      reload()
    } catch (err) {
      toast.error("Action impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    }
  }

  async function handleReject(account: ApiUser) {
    try {
      const response = isSuperadmin
        ? await authService.rejectAdmin(account.user_id)
        : await authService.rejectCaisier(account.user_id)
      toast.success(response.envelope.message)
      reload()
    } catch (err) {
      toast.error("Rejet impossible", {
        description:
          err instanceof ApiError
            ? err.details || err.message
            : "Erreur inattendue",
      })
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <MConfirmDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null)
        }}
        title={
          confirmation?.action === "validate"
            ? "Valider ce compte ?"
            : "Réactiver ce compte ?"
        }
        description={
          confirmation
            ? `${confirmation.account.user_name} (${confirmation.account.user_mail})`
            : ""
        }
        confirmLabel={
          confirmation?.action === "validate" ? "Valider" : "Réactiver"
        }
        onConfirm={() => void handleConfirm()}
      />

      {!embedded ? (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Utilisateurs
            </h1>
            <p className="text-sm text-muted-foreground">
              {isSuperadmin
                ? "Consultez les comptes de tous les rôles et gérez les admins."
                : "Consultez les caissiers que vous avez créés sur votre point de vente."}
            </p>
          </div>
        </header>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Filtres</CardTitle>
          <CardDescription>
            Recherche, tri et filtrage des comptes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Rechercher (nom, e-mail, téléphone)…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value)
                setPage(1)
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortBy}
              onValueChange={(value) =>
                setSortBy(value as (typeof SORT_OPTIONS)[number]["value"])
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortOrder}
              onValueChange={(value) => setSortOrder(value as "ASC" | "DESC")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DESC">Décroissant</SelectItem>
                <SelectItem value="ASC">Croissant</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Liste des utilisateurs</CardTitle>
          <CardDescription>
            {total} compte{total > 1 ? "s" : ""} au total.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Chargement…</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun utilisateur.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Point de vente</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((account) => (
                  <TableRow key={account.user_id}>
                    <TableCell className="font-medium">
                      {account.user_name}
                    </TableCell>
                    <TableCell>{account.user_mail}</TableCell>
                    <TableCell>
                      <AtomBadge variant="secondary">
                        {roleLabel(account.role)}
                      </AtomBadge>
                    </TableCell>
                    <TableCell>
                      {account.user_status ? (
                        <AtomBadge
                          variant={
                            account.user_status === "active"
                              ? "secondary"
                              : account.user_status === "pending"
                                ? "outline"
                                : "destructive"
                          }
                        >
                          {statusLabel(account.user_status)}
                        </AtomBadge>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {account.point_of_sale?.name ??
                        (account.point_of_sale_id
                          ? pointOfSaleNames[account.point_of_sale_id] ??
                            account.point_of_sale_id
                          : "-")}
                    </TableCell>
                    <TableCell>
                      {canManageAccount(account) ? (
                        <div className="flex flex-wrap gap-2">
                          {account.user_status === "pending" ? (
                            <>
                              <AtomButton
                                size="sm"
                                onClick={() =>
                                  setConfirmation({
                                    action: "validate",
                                    account,
                                  })
                                }
                              >
                                Valider
                              </AtomButton>
                              <AtomButton
                                size="sm"
                                variant="destructive"
                                onClick={() => void handleReject(account)}
                              >
                                Rejeter
                              </AtomButton>
                            </>
                          ) : account.user_status === "rejected" ? (
                            <AtomButton
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setConfirmation({ action: "reactivate", account })
                              }
                            >
                              Réactiver
                            </AtomButton>
                          ) : (
                            <AtomButton
                              size="sm"
                              variant="destructive"
                              onClick={() => void handleReject(account)}
                            >
                              Rejeter
                            </AtomButton>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loading && !error && users.length > 0 ? (
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Page {page} / {totalPages}
              </span>
              <div className="flex gap-2">
                <AtomButton
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Précédent
                </AtomButton>
                <AtomButton
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Suivant
                </AtomButton>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
