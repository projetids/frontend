import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MConfirmDialog, MField, MPasswordField } from "@/components/molecules"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { useFormValidation } from "@/hooks/use-form-validation"
import { ApiError } from "@/lib/api-client"
import { roleLabel, statusLabel } from "@/lib/roles"
import {
  emailRule,
  passwordRule,
  phoneRule,
  requiredRule,
  UUID_REGEX,
} from "@/lib/validation"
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

type CreateAdminFormValues = {
  name: string
  mail: string
  phone: string
  password: string
  pointOfSale: string
}

const EMPTY_ADMIN_FORM: CreateAdminFormValues = {
  name: "",
  mail: "",
  phone: "",
  password: "",
  pointOfSale: "",
}

export function UsersPage() {
  const { user } = useAuth()
  const isSuperadmin = user?.role === "superadmin"

  const adminForm = useFormValidation<CreateAdminFormValues>({
    initialValues: EMPTY_ADMIN_FORM,
    rules: {
      name: requiredRule("Le nom est requis."),
      mail: [requiredRule("L'adresse e-mail est requise."), emailRule()],
      phone: phoneRule(),
      password: passwordRule(),
      pointOfSale: requiredRule("Le point de vente est requis."),
    },
  })
  const [creating, setCreating] = useState(false)
  const [showCreate, setShowCreate] = useState(false)

  const [users, setUsers] = useState<ApiUser[]>([])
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

  const handleCreateAdmin = adminForm.handleSubmit(
    async (values) => {
      setCreating(true)
      try {
        const pointOfSale = values.pointOfSale.trim()
        const phone = values.phone.trim()
        const payload: Parameters<typeof authService.register>[0] = {
          user_name: values.name.trim(),
          user_mail: values.mail.trim().toLowerCase(),
          user_password: values.password,
          user_phone: phone || "",
          role: "admin",
        }
        if (UUID_REGEX.test(pointOfSale)) {
          payload.point_of_sale_code = undefined
          // L'API attend un code pour un PV existant ; on tente le code tel quel.
          payload.point_of_sale_code = pointOfSale
        } else {
          payload.point_of_sale_name = pointOfSale
        }
        const { envelope } = await authService.register(payload)
        toast.success(envelope.message || "Demande enregistrée", {
          description:
            "Le compte admin est en attente de validation par un superadmin.",
        })
        adminForm.reset()
        setShowCreate(false)
        reload()
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.code === "CONFLICT") {
            adminForm.setErrors({
              mail: "Un compte utilise déjà ce nom ou cette adresse e-mail.",
            })
            toast.error("Création refusée", {
              description: "Ce nom ou cette adresse e-mail est déjà utilisé.",
            })
          } else if (err.code === "NOT_FOUND") {
            toast.error("Création refusée", {
              description: "Code point de vente introuvable.",
            })
          } else if (err.code === "TOO_MANY_ATTEMPTS") {
            toast.error("Création refusée", {
              description: "Réessayez dans quelques minutes.",
            })
          } else {
            toast.error("Création impossible", {
              description: err.details || err.message,
            })
          }
        } else {
          toast.error("Création impossible", {
            description: "Erreur inattendue",
          })
        }
      } finally {
        setCreating(false)
      }
    },
    () =>
      toast.error("Formulaire incomplet", {
        description: "Corrigez les champs signalés en rouge.",
      }),
  )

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

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Utilisateurs
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestion des comptes.
          </p>
        </div>
        {isSuperadmin ? (
          <AtomButton onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? "Fermer" : "Créer un admin"}
          </AtomButton>
        ) : null}
      </header>

      <Dialog open={isSuperadmin && showCreate} onOpenChange={(open) => { if (!open) { setShowCreate(false); adminForm.reset() } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un compte admin</DialogTitle>
            <DialogDescription>
              Le compte est créé en attente de validation.
            </DialogDescription>
          </DialogHeader>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void handleCreateAdmin()
              }}
              className="grid gap-4"
              >
              <DialogBody>
                <MField
                  label="Nom complet"
                  id="adminName"
                  value={adminForm.values.name}
                  error={adminForm.errors.name}
                  onChange={adminForm.handleChange("name")}
                  disabled={creating}
                  required
                />
                <MField
                  label="Adresse e-mail"
                  type="email"
                  id="adminMail"
                  value={adminForm.values.mail}
                  error={adminForm.errors.mail}
                  onChange={adminForm.handleChange("mail")}
                  disabled={creating}
                  required
                />
                <MField
                  label="Téléphone"
                  id="adminPhone"
                  value={adminForm.values.phone}
                  error={adminForm.errors.phone}
                  onChange={adminForm.handleChange("phone")}
                  disabled={creating}
                />
                <MPasswordField
                  label="Mot de passe"
                  id="adminPassword"
                  value={adminForm.values.password}
                  error={adminForm.errors.password}
                  onChange={adminForm.handleChange("password")}
                  disabled={creating}
                  required
                />
                <MField
                  label="Point de vente (UUID ou nom)"
                  id="adminPointOfSale"
                  value={adminForm.values.pointOfSale}
                  error={adminForm.errors.pointOfSale}
                  onChange={adminForm.handleChange("pointOfSale")}
                  disabled={creating}
                  required
                />          
              </DialogBody>
              <DialogFooter>
                <AtomButton
                  type="button"
                  variant="outline"
                  disabled={creating}
                  onClick={() => {
                    adminForm.reset()
                    setShowCreate(false)
                  }}
                >
                  Annuler
                </AtomButton>
                <AtomButton type="submit" disabled={creating}>
                  {creating ? "Création…" : "Créer l'admin"}
                </AtomButton>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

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
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {account.point_of_sale?.name ??
                        account.point_of_sale_id ??
                        "—"}
                    </TableCell>
                    <TableCell>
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
                              setConfirmation({
                                action: "reactivate",
                                account,
                              })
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