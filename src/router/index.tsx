import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom"
import {
  ArticleFamiliesPage,
  ArticlesPage,
  FicheStockPage,
  FactureVenteDetailPage,
  CaissePage,
  CaisseMouvementsPage,
  CaisseRapportXPage,
  ClientsPage,
  SplitArticlesPage,
  PointOfSalesPage,
  PalettesPage,
  DepotsPage,
  ProfilePage,
  SuppliersPage,
  UserPermissionsPage,
  ValidationPage,
  StocksPage,
  StatsPage,
  AchatsPage,
  TransfertsPage,
  InventairesPage,
  VentesPage,
  HomePage,
  LicensesPage,
} from "@/pages"
import Login from "@/components/shadcn-studio/blocks/login-page-01/login-page-01"
import Register from "@/components/shadcn-studio/blocks/register-page-01/register-page-01"
import { ForgotPasswordPage, ResetPasswordPage } from "@/pages"
import { TAuthenticatedLayout } from "@/components/templates"
import { ProtectedRoute } from "./protected-route"
import { NotFoundPage } from "@/pages/not-found-page"
import type { ApiRole } from "@/types/api"
import { useAuth } from "@/context/auth-context"

export type AppRole = ApiRole

// Codes POS (flags api2) associés aux écrans existants. Les écrans sans
// équivalent dans la grille restent protégés par leur seul rôle.
const POS_PERMISSIONS = {
  transfers: ["A05"],
  clients: ["A09"],
  dataImport: ["A33"],
} as const

const allRoles: AppRole[] = ["superadmin", "admin", "cashier"]
const managementRoles: AppRole[] = ["superadmin", "admin"]
const caisseRoles: AppRole[] = ["cashier"]
const adminOnlyRoles: AppRole[] = ["admin"]

function AppHomeRoute() {
  const { user } = useAuth()
  if (user?.role === "cashier") return <HomePage />
  if (user?.role === "admin") {
    return <Navigate to="/ventes/factures" replace />
  }
  if (user?.role === "superadmin") return <Navigate to="/licenses" replace />
  return <Navigate to="/dashboard" replace />
}

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <TAuthenticatedLayout />,
        children: [
          { path: "/", element: <AppHomeRoute />, handle: { roles: allRoles } },
          {
            path: "/dashboard",
            element: <StatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/profile",
            element: <ProfilePage />,
            handle: { roles: allRoles },
          },
          {
            path: "/licenses",
            element: <LicensesPage />,
            handle: { roles: managementRoles },
          },
          {
            path: "/validation",
            element: <ValidationPage />,
            handle: { roles: managementRoles },
          },
          {
            path: "/suppliers",
            element: <SuppliersPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/article-families",
            element: <ArticleFamiliesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/articles",
            element: <ArticlesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/articles/fiche-stock",
            element: <FicheStockPage />,
            handle: { roles: managementRoles, menuPath: "/articles" },
          },
          {
            path: "/depots",
            element: <DepotsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/stocks",
            element: <StocksPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/stocks/etat",
            element: <StocksPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/stocks/mouvements",
            element: <StocksPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/stocks/bon-entree",
            element: <StocksPage dedicatedBonMode="entree" />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/stocks/bon-sortie",
            element: <StocksPage dedicatedBonMode="sortie" />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/transferts",
            element: <TransfertsPage />,
            handle: {
              roles: adminOnlyRoles,
              permissions: [...POS_PERMISSIONS.transfers],
            },
          },
          {
            path: "/inventaires",
            element: <InventairesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/achats",
            element: <AchatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/achats/commandes",
            element: <AchatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/achats/receptions",
            element: <AchatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/achats/factures",
            element: <AchatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/achats/rapports",
            element: <AchatsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/caisse",
            element: <CaissePage />,
            handle: { roles: caisseRoles },
          },
          {
            path: "/caisse/rapport-x",
            element: <CaisseRapportXPage />,
            handle: { roles: caisseRoles },
          },
          {
            path: "/caisse/mouvements",
            element: <CaisseMouvementsPage />,
            handle: { roles: caisseRoles },
          },
          {
            path: "/split-articles",
            element: <SplitArticlesPage />,
            handle: {
              roles: adminOnlyRoles,
              permissions: [...POS_PERMISSIONS.dataImport],
            },
          },
          {
            path: "/ventes",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/commandes",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/livraisons",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/factures",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/factures/detail",
            element: <FactureVenteDetailPage />,
            handle: { roles: adminOnlyRoles, menuPath: "/ventes/factures" },
          },
          {
            path: "/ventes/rapports",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/ca-par-famille",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/ventes/ca-par-article",
            element: <VentesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/clients",
            element: <ClientsPage />,
            handle: {
              roles: adminOnlyRoles,
              permissions: [...POS_PERMISSIONS.clients],
            },
          },
          {
            path: "/point-of-sales",
            element: <PointOfSalesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/user-permissions",
            element: <UserPermissionsPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "/users",
            element: (
              <Navigate
                to="/validation"
                replace
                state={{ validationTab: "validation" }}
              />
            ),
            handle: { roles: managementRoles },
          },
          {
            path: "/palettes",
            element: <PalettesPage />,
            handle: { roles: adminOnlyRoles },
          },
          {
            path: "*",
            element: <NotFoundPage />,
            handle: { roles: allRoles },
          },
        ],
      },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
