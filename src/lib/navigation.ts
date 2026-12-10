import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  BoxesIcon,
  ChartNoAxesCombinedIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileTextIcon,
  FolderTreeIcon,
  KeyRoundIcon,
  PackageIcon,
  PaletteIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  StoreIcon,
  TruckIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
  WarehouseIcon,
} from "lucide-react"
import type { TAppSidebarGroup } from "@/components/templates/t-app-sidebar"

// Navigation organisée par modules, avec les vues disponibles dans chaque page.
// Les rôles et permissions reproduisent les règles du routeur.
export const appNavigation: TAppSidebarGroup[] = [
  {
    label: "Pilotage",
    items: [
      {
        label: "Tableau de bord",
        icon: ChartNoAxesCombinedIcon,
        href: "/dashboard",
        roles: ["superadmin", "admin"],
      },
      {
        label: "Rapports",
        icon: ChartNoAxesCombinedIcon,
        href: "/ventes/rapports",
        roles: ["admin"],
      },
    ],
  },
  {
    label: "Opérations principales",
    items: [
      {
        label: "Ventes",
        icon: WalletIcon,
        roles: ["admin"],
        children: [
          {
            label: "Suivi des ventes",
            icon: WalletIcon,
            href: "/ventes?tab=comptant",
            roles: ["admin"],
          },
          {
            label: "Bon de commande",
            icon: ClipboardListIcon,
            href: "/ventes/commandes",
            roles: ["admin"],
          },
          {
            label: "Bon de livraison",
            icon: TruckIcon,
            href: "/ventes/livraisons",
            roles: ["admin"],
          },
          {
            label: "Factures de ventes",
            icon: FileTextIcon,
            href: "/ventes/factures",
            roles: ["admin"],
          },
          {
            label: "CA par famille",
            icon: ChartNoAxesCombinedIcon,
            href: "/ventes/ca-par-famille",
            roles: ["admin"],
          },
          {
            label: "CA par article",
            icon: ChartNoAxesCombinedIcon,
            href: "/ventes/ca-par-article",
            roles: ["admin"],
          },
        ],
      },
      {
        label: "Achats",
        icon: ShoppingCartIcon,
        roles: ["admin"],
        children: [
          {
            label: "Bons de commande",
            icon: ClipboardListIcon,
            href: "/achats/commandes",
            roles: ["admin"],
          },
          {
            label: "Bons de réception",
            icon: TruckIcon,
            href: "/achats/receptions",
            roles: ["admin"],
          },
          {
            label: "Factures d'achat",
            icon: FileTextIcon,
            href: "/achats/factures",
            roles: ["admin"],
          },
          {
            label: "Rapports des achats",
            icon: ChartNoAxesCombinedIcon,
            href: "/achats/rapports",
            roles: ["admin"],
          },
        ],
      },
      {
        label: "Stocks",
        icon: BoxesIcon,
        roles: ["admin"],
        children: [
          {
            label: "Inventaires",
            icon: ClipboardCheckIcon,
            href: "/inventaires",
            roles: ["admin"],
          },
          {
            label: "Bons d'entrée",
            icon: ArrowDownToLineIcon,
            href: "/stocks/bon-entree",
            roles: ["admin"],
          },
          {
            label: "Bons de sortie",
            icon: ArrowUpFromLineIcon,
            href: "/stocks/bon-sortie",
            roles: ["admin"],
          },
          {
            label: "État de stock",
            icon: PackageIcon,
            href: "/stocks/etat",
            roles: ["admin"],
          },
          {
            label: "Mouvements de stock",
            icon: BoxesIcon,
            href: "/stocks/mouvements",
            roles: ["admin"],
          },
          {
            label: "Transferts",
            icon: ArrowUpFromLineIcon,
            href: "/transferts",
            roles: ["admin"],
            permissions: ["A05"],
          },
        ],
      },
      {
        label: "Caisse",
        icon: ShoppingCartIcon,
        href: "/caisse",
        roles: ["cashier"],
      },
    ],
  },
  {
    label: "Gestion de fichiers",
    items: [
      {
        label: "Clients",
        icon: UsersIcon,
        href: "/clients",
        roles: ["admin"],
        permissions: ["A09"],
      },
      {
        label: "Fournisseurs",
        icon: TruckIcon,
        href: "/suppliers",
        roles: ["admin"],
      },
      {
        label: "Articles",
        icon: PackageIcon,
        href: "/articles",
        roles: ["admin"],
      },
      {
        label: "Familles d'articles",
        icon: FolderTreeIcon,
        href: "/article-families",
        roles: ["admin"],
      },
      {
        label: "Points de vente",
        icon: StoreIcon,
        href: "/point-of-sales",
        roles: ["admin"],
      },
      {
        label: "Dépôts",
        icon: WarehouseIcon,
        href: "/depots",
        roles: ["admin"],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        label: "Validation des comptes",
        icon: ShieldCheckIcon,
        href: "/validation",
        roles: ["superadmin", "admin"],
      },
      {
        label: "Permissions",
        icon: KeyRoundIcon,
        href: "/user-permissions",
        roles: ["admin"],
      },
      {
        label: "Palettes de couleurs",
        icon: PaletteIcon,
        href: "/palettes",
        roles: ["admin"],
      },
    ],
  },
  {
    label: "Compte",
    items: [
      { label: "Mon profil", icon: UserRoundIcon, href: "/profile" },
    ],
  },
]
