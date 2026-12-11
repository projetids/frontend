import { Link } from "react-router-dom"

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-background px-6 py-12">
      <div className="max-w-lg text-center">
        <p className="text-sm font-semibold tracking-widest text-primary">
          404
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Page introuvable
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Cette adresse n’existe pas ou n’est pas disponible dans le menu de
          votre profil.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Retour à l’accueil
        </Link>
      </div>
    </main>
  )
}
