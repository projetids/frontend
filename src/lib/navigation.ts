import {
  BoxesIcon,
  ChartNoAxesCombinedIcon,
  ClipboardCheckIcon,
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
  WarehouseIcon,
  WalletIcon,
} from "lucide-react"
import type { TAppSidebarGroup } from "@/components/templates/t-app-sidebar"

// Navigation de la barre latérale pour les utilisateurs connectés.
// Seules les routes réellement livrées sont listées ; les modules à venir
// seront ajoutés ici au fur et à mesure.
// `roles` masque les entrées réservées à certains rôles (docs/auth.md §5).
export const appNavigation: TAppSidebarGroup[] = [
  {
    label: "Opérations principales",
    items: [
      {
        label: "Ventes",
        icon: WalletIcon,
        href: "/ventes",
        roles: ["admin"],
        permissions: ["A40"],
      },
      {
        label: "Achats",
        icon: ShoppingCartIcon,
        href: "/achats",
        roles: ["admin"],
        permissions: ["A24"],
      },
      {
        label: "Stocks",
        icon: BoxesIcon,
        href: "/stocks",
        roles: ["admin"],
        permissions: ["A05", "A25"],
      },
      {
        label: "Caisse",
        icon: ShoppingCartIcon,
        href: "/caisse",
        roles: ["admin", "cashier"],
      },
    ],
  },
  {
    label: "Pilotage",
    items: [
      {
        label: "Tableau de bord",
        icon: ChartNoAxesCombinedIcon,
        href: "/dashboard",
        roles: ["superadmin", "admin"],
      },
    ],
  },
  {
    label: "Gestion",
    items: [
      {
        label: "Points de vente",
        icon: StoreIcon,
        href: "/point-of-sales",
        roles: ["admin"],
      },
      {
        label: "Fournisseurs",
        icon: TruckIcon,
        href: "/suppliers",
        roles: ["admin"],
      },
      {
        label: "Familles d'articles",
        icon: FolderTreeIcon,
        href: "/article-families",
        roles: ["admin"],
      },
      {
        label: "Articles",
        icon: PackageIcon,
        href: "/articles",
        roles: ["admin"],
      },
      {
        label: "Dépôts",
        icon: WarehouseIcon,
        href: "/depots",
        roles: ["admin"],
      },
      {
        label: "Inventaires",
        icon: ClipboardCheckIcon,
        href: "/inventaires",
        roles: ["admin"],
        permissions: ["A05"],
      },
      {
        label: "Clients",
        icon: UsersIcon,
        href: "/clients",
        roles: ["admin"],
        permissions: ["A09"],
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
        roles: ["admin"],
      },
      {
        label: "Permissions",
        icon: KeyRoundIcon,
        href: "/user-permissions",
        roles: ["admin"],
      },
      {
        label: "Utilisateurs",
        icon: UsersIcon,
        href: "/users",
        roles: ["superadmin", "admin"],
      },
      /* Entrée masquée à la demande du client ; à réactiver si nécessaire.
      {
        label: "Séparation Articles.xls",
        icon: UploadIcon,
        href: "/split-articles",
        roles: ["admin"],
        permissions: ["A33"],
      },
      */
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
