"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { EyeOffIcon, EyeIcon } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/context/auth-context"
import { MConfirmDialog } from "@/components/molecules"
import { useFormValidation } from "@/hooks/use-form-validation"
import { ApiError } from "@/lib/api-client"
import {
  emailRule,
  passwordRule,
  phoneRule,
  requiredRule,
  sameAsRule,
} from "@/lib/validation"

type RegisterFormValues = {
  user_name: string
  user_mail: string
  user_phone: string
  user_password: string
  confirm: string
  point_of_sale_code: string
  point_of_sale_name: string
  point_of_sale_address: string
  point_of_sale_description: string
}

const RegisterForm = () => {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [isVisible, setIsVisible] = useState(false)
  const [isConfirmVisible, setIsConfirmVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [posMode, setPosMode] = useState<"code" | "name">("code")
  // DTO API : user_name, user_mail, user_password, user_phone
  const form = useFormValidation<RegisterFormValues>({
    initialValues: {
      user_name: "",
      user_mail: "",
      user_phone: "",
      user_password: "",
      confirm: "",
      point_of_sale_code: "",
      point_of_sale_name: "",
      point_of_sale_address: "",
      point_of_sale_description: "",
    },
    rules: {
      user_name: requiredRule("Le nom est requis."),
      user_mail: [requiredRule("L'adresse e-mail est requise."), emailRule()],
      user_phone: [
        requiredRule("Le numéro de téléphone est requis."),
        phoneRule(),
      ],
      user_password: passwordRule(),
      confirm: sameAsRule<RegisterFormValues>(
        "user_password",
        "Les mots de passe ne correspondent pas."
      ),
      point_of_sale_code: (value) => {
        if (posMode !== "code") return null
        return String(value).trim() ? null : "Le code du point de vente est requis."
      },
      point_of_sale_name: (value) => {
        if (posMode !== "name") return null
        return String(value).trim() ? null : "Le nom du point de vente est requis."
      },
    },
  })

  const handleSubmit = form.handleSubmit(
    () => {
      // Formulaire valide : on demande une confirmation explicite avant
      // de créer définitivement le compte.
      setConfirmOpen(true)
    },
    () =>
      toast.error("Formulaire incomplet", {
        description: "Corrigez les champs signalés en rouge.",
      })
  )

  async function handleConfirm() {
    setLoading(true)
    const values = form.values
    try {
      const payload: Parameters<typeof register>[0] = {
        user_name: values.user_name.trim(),
        user_mail: values.user_mail.trim().toLowerCase(),
        user_password: values.user_password,
        user_phone: values.user_phone.trim(),
        role: "admin",
      }
      if (posMode === "code") {
        payload.point_of_sale_code = values.point_of_sale_code.trim()
      } else {
        payload.point_of_sale_name = values.point_of_sale_name.trim()
        if (values.point_of_sale_address.trim())
          payload.point_of_sale_address = values.point_of_sale_address.trim()
        if (values.point_of_sale_description.trim())
          payload.point_of_sale_description =
            values.point_of_sale_description.trim()
      }
      await register(payload)
      toast.success("Compte créé", {
        description:
          "Votre demande a été enregistrée. Vous pourrez vous connecter dès qu'un administrateur principal l'aura validée.",
      })
      navigate("/login", { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        let description = err.details || err.message
        if (err.code === "CONFLICT")
          description = "Un compte existe déjà avec cet e-mail ou ce nom."
        else if (err.code === "NOT_FOUND")
          description = "Code point de vente introuvable."
        else if (err.code === "TOO_MANY_ATTEMPTS")
          description = "Réessayez dans quelques minutes."
        else if (err.status === 400)
          description =
            "Choisissez un point de vente existant ou créez-en un."
        toast.error("Inscription refusée", { description })
      } else {
        toast.error("Inscription refusée", { description: "Erreur inattendue" })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <MConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Créer ce compte ?"
        description={`Le compte ${form.values.user_mail.trim().toLowerCase()} sera créé avec le rôle caissier. Vérifiez les informations avant de continuer.`}
        confirmLabel="Créer le compte"
        onConfirm={() => void handleConfirm()}
      />
      <FieldGroup className="gap-4">
        <Field className="gap-2">
          <FieldLabel htmlFor="userName" className="leading-5" required>
            Nom complet
          </FieldLabel>
          <Input
            id="userName"
            placeholder="Jean Dupont"
            value={form.values.user_name}
            onChange={form.handleChange("user_name")}
            aria-invalid={Boolean(form.errors.user_name)}
            required
          />
        </Field>
        <Field className="gap-2">
          <FieldLabel htmlFor="registerMail" className="leading-5" required>
            Adresse e-mail
          </FieldLabel>
          <Input
            type="email"
            id="registerMail"
            placeholder="jean.dupont@exemple.mg"
            value={form.values.user_mail}
            onChange={form.handleChange("user_mail")}
            aria-invalid={Boolean(form.errors.user_mail)}
            required
          />
        </Field>
        <Field className="gap-2">
          <FieldLabel htmlFor="userPhone" className="leading-5" required>
            Téléphone
          </FieldLabel>
          <Input
            id="userPhone"
            placeholder="+2250700000000"
            value={form.values.user_phone}
            onChange={form.handleChange("user_phone")}
            aria-invalid={Boolean(form.errors.user_phone)}
            required
          />
        </Field>
        <Field className="gap-2">
          <FieldLabel className="leading-5" required>
            Point de vente
          </FieldLabel>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={posMode === "code" ? "default" : "outline"}
              size="sm"
              onClick={() => setPosMode("code")}
            >
              Rejoindre (code)
            </Button>
            <Button
              type="button"
              variant={posMode === "name" ? "default" : "outline"}
              size="sm"
              onClick={() => setPosMode("name")}
            >
              Créer (nom)
            </Button>
          </div>
        </Field>
        {posMode === "code" ? (
          <Field className="gap-2">
            <FieldLabel htmlFor="posCode" className="leading-5" required>
              Code du point de vente
            </FieldLabel>
            <Input
              id="posCode"
              placeholder="POS-SEED-001"
              value={form.values.point_of_sale_code}
              onChange={form.handleChange("point_of_sale_code")}
              aria-invalid={Boolean(form.errors.point_of_sale_code)}
              required
            />
            {form.errors.point_of_sale_code ? (
              <p className="text-sm text-destructive">
                {form.errors.point_of_sale_code}
              </p>
            ) : null}
          </Field>
        ) : (
          <>
            <Field className="gap-2">
              <FieldLabel htmlFor="posName" className="leading-5" required>
                Nom du point de vente
              </FieldLabel>
              <Input
                id="posName"
                placeholder="Boutique Analakely"
                value={form.values.point_of_sale_name}
                onChange={form.handleChange("point_of_sale_name")}
                aria-invalid={Boolean(form.errors.point_of_sale_name)}
                required
              />
              {form.errors.point_of_sale_name ? (
                <p className="text-sm text-destructive">
                  {form.errors.point_of_sale_name}
                </p>
              ) : null}
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor="posAddress" className="leading-5">
                Adresse (optionnel)
              </FieldLabel>
              <Input
                id="posAddress"
                placeholder="Lot II A 12, Analakely"
                value={form.values.point_of_sale_address}
                onChange={form.handleChange("point_of_sale_address")}
              />
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor="posDescription" className="leading-5">
                Description (optionnel)
              </FieldLabel>
              <Input
                id="posDescription"
                placeholder="Point de vente centre-ville"
                value={form.values.point_of_sale_description}
                onChange={form.handleChange("point_of_sale_description")}
              />
            </Field>
          </>
        )}
        <Field className="w-full gap-2">
          <FieldLabel htmlFor="registerPassword" className="leading-5" required>
            Mot de passe
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="registerPassword"
              type={isVisible ? "text" : "password"}
              placeholder="••••••••••••••••"
              value={form.values.user_password}
              onChange={form.handleChange("user_password")}
              aria-invalid={Boolean(form.errors.user_password)}
              autoComplete="new-password"
              required
            />
            <InputGroupAddon align="inline-end" className="pr-1.5">
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => setIsVisible((prevState) => !prevState)}
                className="rounded-l-none text-muted-foreground hover:bg-transparent"
              >
                {isVisible ? <EyeOffIcon /> : <EyeIcon />}
                <span className="sr-only">
                  {isVisible ? "Masquer" : "Afficher"}
                </span>
              </Button>
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Field className="w-full gap-2">
          <FieldLabel htmlFor="registerConfirm" className="leading-5" required>
            Confirmer le mot de passe
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="registerConfirm"
              type={isConfirmVisible ? "text" : "password"}
              value={form.values.confirm}
              onChange={form.handleChange("confirm")}
              aria-invalid={Boolean(form.errors.confirm)}
              autoComplete="new-password"
              required
            />
            <InputGroupAddon align="inline-end" className="pr-1.5">
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => setIsConfirmVisible((previous) => !previous)}
                className="rounded-l-none text-muted-foreground hover:bg-transparent"
                aria-label={
                  isConfirmVisible
                    ? "Masquer le mot de passe"
                    : "Afficher le mot de passe"
                }
              >
                {isConfirmVisible ? <EyeOffIcon /> : <EyeIcon />}
                <span className="sr-only">
                  {isConfirmVisible ? "Masquer" : "Afficher"}
                </span>
              </Button>
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Field className="gap-2">
          {Object.entries(form.errors).map(([key, message]) =>
            message ? (
              <p key={key} className="text-sm text-destructive">
                {message}
              </p>
            ) : null
          )}
        </Field>
        <Field>
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? "Création…" : "Créer un compte"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}

export default RegisterForm
