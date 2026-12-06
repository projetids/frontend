import { useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import { cn } from "cn"
import { toast } from "sonner"
import { AtomBadge, AtomButton } from "@/components/atoms"
import { MField, MPasswordField } from "@/components/molecules"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Checkbox,
} from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/context/auth-context"
import { useFormValidation } from "@/hooks/use-form-validation"
import { ApiError } from "@/lib/api-client"
import { roleLabel } from "@/lib/roles"
import {
  emailRule,
  passwordRule,
  phoneRule,
  requiredRule,
} from "@/lib/validation"
import * as authService from "@/services/auth.service"
import { listPointOfSaleOptions } from "@/services/point-of-sale.service"
import { UsersPage } from "@/pages/users-page"
import type { ApiPointOfSale } from "@/types/api"

// Création des comptes et liste des utilisateurs dans l'onglet Validation.

type CreateAdminFormValues = {
  name: string
  mail: string
  phone: string
  password: string
  pointOfSales: string[]
  pointOfSaleName: string
}

const EMPTY_ADMIN_FORM: CreateAdminFormValues = {
  name: "",
  mail: "",
  phone: "",
  password: "",
  pointOfSales: [],
  pointOfSaleName: "",
}

const NEW_POINT_OF_SALE = "__new_point_of_sale__"

type CreateCaisierFormValues = {
  name: string
  mail: string
  phone: string
  pointOfSale: string
}

const EMPTY_CAISIER_FORM: CreateCaisierFormValues = {
  name: "",
  mail: "",
  phone: "",
  pointOfSale: "",
}

type ValidationTab = "creation" | "validation"

export function ValidationPage() {
  const { user } = useAuth()
  const location = useLocation()
  const isSuperadmin = user?.role === "superadmin"
  const locationState = location.state as { validationTab?: string } | null
  const [pointOfSaleOptions, setPointOfSaleOptions] = useState<
    ApiPointOfSale[]
  >([])
  const [pointOfSaleOptionsLoading, setPointOfSaleOptionsLoading] =
    useState(true)
  const adminForm = useFormValidation<CreateAdminFormValues>({
    initialValues: EMPTY_ADMIN_FORM,
    rules: {
      name: requiredRule("Le nom est requis."),
      mail: [requiredRule("L'adresse e-mail est requise."), emailRule()],
      phone: phoneRule(),
      password: passwordRule(),
      pointOfSales: (values) =>
        values.length === 0 ? "Sélectionnez au moins un point de vente." : undefined,
      pointOfSaleName: (value, values) =>
        values.pointOfSales.includes(NEW_POINT_OF_SALE) && !value.trim()
          ? "Le nom du point de vente est requis."
          : undefined,
    },
  })
  const [creating, setCreating] = useState(false)
  const caissierForm = useFormValidation<CreateCaisierFormValues>({
    initialValues: EMPTY_CAISIER_FORM,
    rules: {
      name: requiredRule("Le nom est requis."),
      mail: [requiredRule("L'adresse e-mail est requise."), emailRule()],
      phone: phoneRule(),
      pointOfSale: requiredRule("Le point de vente est requis."),
    },
  })
  const [creatingCaisier, setCreatingCaisier] = useState(false)
  const [tab, setTab] = useState<ValidationTab>(() =>
    locationState?.validationTab === "validation" ? "validation" : "creation",
  )

  useEffect(() => {
    let cancelled = false
    if (!isSuperadmin) return

    setPointOfSaleOptionsLoading(true)
    void listPointOfSaleOptions()
      .then(({ options }) => {
        if (cancelled) return
        setPointOfSaleOptions(options)
        if (options.length === 0) {
          adminForm.setFieldValue("pointOfSales", [NEW_POINT_OF_SALE])
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error("Chargement des points de vente impossible", {
            description:
              err instanceof ApiError
                ? err.details || err.message
                : "Erreur inattendue",
          })
        }
      })
      .finally(() => {
        if (!cancelled) setPointOfSaleOptionsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [isSuperadmin, adminForm.setFieldValue])

  useEffect(() => {
    let cancelled = false
    if (isSuperadmin) return

    setPointOfSaleOptionsLoading(true)
    void authService.getCashierPointOfSales()
      .then(({ pointsOfSale }) => {
        if (cancelled) return
        setPointOfSaleOptions(pointsOfSale)
        if (pointsOfSale.length === 1) {
          caissierForm.setFieldValue("pointOfSale", pointsOfSale[0].id)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error("Chargement des points de vente impossibles", {
            description: err instanceof ApiError ? err.details || err.message : "Erreur inattendue",
          })
        }
      })
      .finally(() => {
        if (!cancelled) setPointOfSaleOptionsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [isSuperadmin, caissierForm.setFieldValue])

  const handleCreateAdmin = adminForm.handleSubmit(
    async (values) => {
      setCreating(true)
      try {
        const selectedPointOfSales = values.pointOfSales.filter(
          (pointOfSale) => pointOfSale !== NEW_POINT_OF_SALE,
        )
        const createsNewPointOfSale = values.pointOfSales.includes(NEW_POINT_OF_SALE)
        const phone = values.phone.trim()
        const { envelope } = await authService.createAdmin({
          user_name: values.name.trim(),
          user_mail: values.mail.trim().toLowerCase(),
          user_password: values.password,
          ...(phone ? { user_phone: phone } : {}),
          ...(createsNewPointOfSale
            ? { point_of_sale_name: values.pointOfSaleName.trim() }
            : { point_of_sale_codes: selectedPointOfSales }),
        })
        toast.success(envelope.message)
        adminForm.reset()
        if (createsNewPointOfSale) {
          void listPointOfSaleOptions()
            .then(({ options }) => setPointOfSaleOptions(options))
            .catch(() => undefined)
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === "CONFLICT") {
          adminForm.setErrors({
            mail: "Un compte utilise déjà ce nom ou cette adresse e-mail.",
          })
          toast.error("Création refusée", {
            description: "Ce nom ou cette adresse e-mail est déjà utilisé.",
          })
        } else {
          toast.error("Création impossible", {
            description:
              err instanceof ApiError
                ? err.details || err.message
                : "Erreur inattendue",
          })
        }
      } finally {
        setCreating(false)
      }
    },
    () =>
      toast.error("Formulaire incomplet", {
        description: "Corrigez les champs signalés en rouge.",
      })
  )

  const handleCreateCaisier = caissierForm.handleSubmit(
    async (values) => {
      setCreatingCaisier(true)
      try {
        const phone = values.phone.trim()
        const { envelope, temporary_password, email_sent } = await authService.createCashier({
          user_name: values.name.trim(),
          user_mail: values.mail.trim().toLowerCase(),
          ...(phone ? { user_phone: phone } : {}),
          point_of_sale_id: values.pointOfSale,
        })
        if (email_sent) {
          toast.success("Caissier créé et identifiants envoyés", {
            description: `Un email a été envoyé à ${values.mail.trim().toLowerCase()}. Le changement du mot de passe sera obligatoire à la première connexion.`,
          })
        } else {
          toast.error("Caissier créé, mais email non envoyé", {
            description: temporary_password
              ? `Transmettez ce mot de passe temporaire au caissier : ${temporary_password}`
              : envelope.message,
          })
        }
        caissierForm.reset()
      } catch (err) {
        if (err instanceof ApiError && err.code === "CONFLICT") {
          caissierForm.setErrors({
            mail: "Un compte utilise déjà ce nom ou cette adresse e-mail.",
          })
          toast.error("Création refusée", {
            description: "Ce nom ou cette adresse e-mail est déjà utilisé.",
          })
        } else {
          toast.error("Création impossible", {
            description:
              err instanceof ApiError
                ? err.details || err.message
                : "Erreur inattendue",
          })
        }
      } finally {
        setCreatingCaisier(false)
      }
    },
    () =>
      toast.error("Formulaire incomplet", {
        description: "Corrigez les champs signalés en rouge.",
      })
  )

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AtomBadge variant="outline">Administration</AtomBadge>
          {user ? (
            <AtomBadge variant="secondary">{roleLabel(user.role)}</AtomBadge>
          ) : null}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Validation des comptes
        </h1>
        <p className="text-muted-foreground">
          Créez les comptes dans l&apos;onglet Création et gérez les utilisateurs
          dans l&apos;onglet Validation.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Validation des comptes</CardTitle>
          <CardDescription>
            Créez des comptes ou consultez la liste des utilisateurs.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div
            role="tablist"
            aria-label="Vues de la validation"
            className="inline-flex items-center gap-1 rounded-lg border bg-muted/40 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "creation"}
              onClick={() => setTab("creation")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors",
                tab === "creation"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Création
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "validation"}
              onClick={() => setTab("validation")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors",
                tab === "validation"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Validation
            </button>
          </div>

      {tab === "creation" && isSuperadmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Créer un compte admin</CardTitle>
            <CardDescription>
              Le compte est créé en attente : validez-le ensuite pour
              l&apos;activer. Il sera automatiquement rattaché au point de vente
              sélectionné.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateAdmin} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <MField
                  label="Nom complet"
                  id="adminName"
                  value={adminForm.values.name}
                  error={adminForm.errors.name}
                  onChange={adminForm.handleChange("name")}
                  autoComplete="off"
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
                  autoComplete="off"
                  disabled={creating}
                  required
                />
                <MField
                  label="Téléphone"
                  id="adminPhone"
                  value={adminForm.values.phone}
                  error={adminForm.errors.phone}
                  description="Optionnel - utilisé pour vous contacter."
                  onChange={adminForm.handleChange("phone")}
                  autoComplete="off"
                  disabled={creating}
                />
                <MPasswordField
                  label="Mot de passe"
                  id="adminPassword"
                  value={adminForm.values.password}
                  error={adminForm.errors.password}
                  description="8 caractères min., avec casse variée, chiffre et caractère spécial."
                  onChange={adminForm.handleChange("password")}
                  autoComplete="new-password"
                  disabled={creating}
                  required
                />
              </div>
              <div className="grid gap-2">
                <span className="text-sm font-medium">Points de vente attribués</span>
                {pointOfSaleOptionsLoading ? (
                  <p className="text-sm text-muted-foreground">
                    Chargement des points de vente…
                  </p>
                ) : pointOfSaleOptions.length > 0 ? (
                  <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">
                    {pointOfSaleOptions.map((pointOfSale) => (
                      <label
                        key={pointOfSale.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={adminForm.values.pointOfSales.includes(
                            pointOfSale.point_of_sale_code,
                          )}
                          disabled={creating}
                          onCheckedChange={(checked) => {
                            const selected = adminForm.values.pointOfSales.filter(
                              (value) => value !== NEW_POINT_OF_SALE,
                            )
                            adminForm.setFieldValue(
                              "pointOfSales",
                              checked
                                ? [...selected, pointOfSale.point_of_sale_code]
                                : selected.filter(
                                    (value) => value !== pointOfSale.point_of_sale_code,
                                  ),
                            )
                          }}
                        />
                        <span>
                          {pointOfSale.name} ({pointOfSale.point_of_sale_code})
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Aucun point de vente disponible. Un nouveau sera créé pour cet admin.
                  </p>
                )}
                {adminForm.errors.pointOfSales ? (
                  <p className="text-sm text-destructive">
                    {adminForm.errors.pointOfSales}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  L&apos;admin pourra gérer les caissiers de tous les points de vente sélectionnés.
                </p>
              </div>
              {adminForm.values.pointOfSales.includes(NEW_POINT_OF_SALE) ? (
                <MField
                  label="Nom du nouveau point de vente"
                  id="adminPointOfSaleName"
                  value={adminForm.values.pointOfSaleName}
                  error={adminForm.errors.pointOfSaleName}
                  onChange={adminForm.handleChange("pointOfSaleName")}
                  autoComplete="off"
                  disabled={creating}
                  required
                />
              ) : null}
              <div>
                <AtomButton
                  type="submit"
                  disabled={creating || pointOfSaleOptionsLoading}
                >
                  {creating ? "Création…" : "Créer l'admin"}
                </AtomButton>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {tab === "creation" && !isSuperadmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Créer un caissier</CardTitle>
            <CardDescription>
              Le compte est créé actif sur le point de vente choisi. Les identifiants
              temporaires sont envoyés à l'adresse e-mail saisie ; le caissier
              devra changer son mot de passe à sa première connexion.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCaisier} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <MField
                  label="Nom complet"
                  id="caissierName"
                  value={caissierForm.values.name}
                  error={caissierForm.errors.name}
                  onChange={caissierForm.handleChange("name")}
                  autoComplete="off"
                  disabled={creatingCaisier}
                  required
                />
                <MField
                  label="Adresse e-mail"
                  type="email"
                  id="caissierMail"
                  value={caissierForm.values.mail}
                  error={caissierForm.errors.mail}
                  onChange={caissierForm.handleChange("mail")}
                  autoComplete="off"
                  disabled={creatingCaisier}
                  required
                />
                <MField
                  label="Téléphone"
                  id="caissierPhone"
                  value={caissierForm.values.phone}
                  error={caissierForm.errors.phone}
                  description="Optionnel - utilisé pour vous contacter."
                  onChange={caissierForm.handleChange("phone")}
                  autoComplete="off"
                  disabled={creatingCaisier}
                />
              </div>
              <div className="grid max-w-xl gap-2">
                <label htmlFor="cashierPointOfSale" className="text-sm font-medium">
                  Point de vente du caissier
                </label>
                <Select
                  value={caissierForm.values.pointOfSale}
                  onValueChange={(value) =>
                    caissierForm.setFieldValue("pointOfSale", value)
                  }
                  disabled={creatingCaisier || pointOfSaleOptionsLoading || pointOfSaleOptions.length === 0}
                >
                  <SelectTrigger id="cashierPointOfSale">
                    <SelectValue
                      placeholder={
                        pointOfSaleOptionsLoading
                          ? "Chargement des points de vente…"
                          : "Choisir un point de vente"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {pointOfSaleOptions.map((pointOfSale) => (
                      <SelectItem key={pointOfSale.id} value={pointOfSale.id}>
                        {pointOfSale.name} ({pointOfSale.point_of_sale_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {caissierForm.errors.pointOfSale ? (
                  <p className="text-sm text-destructive">
                    {caissierForm.errors.pointOfSale}
                  </p>
                ) : null}
              </div>
              <div>
                <AtomButton
                  type="submit"
                  disabled={creatingCaisier || pointOfSaleOptionsLoading || pointOfSaleOptions.length === 0}
                >
                  {creatingCaisier ? "Création…" : "Créer le caissier"}
                </AtomButton>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {tab === "validation" ? <UsersPage embedded /> : null}
        </CardContent>
      </Card>
    </div>
  )
}
