import {
  ArrowDownToLineIcon,
  ArrowLeftRightIcon,
  ArrowUpFromLineIcon,
  BarChart3Icon,
  BoxesIcon,
  ChartNoAxesCombinedIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileTextIcon,
  FolderTreeIcon,
  KeyRoundIcon,
  LockIcon,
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
import type { ApiRole } from "@/types/api"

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
        roles: ["admin"],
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
            label: "Factures ventes",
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
      {
        label: "X de caisse",
        icon: BarChart3Icon,
        href: "/caisse/rapport-x",
        roles: ["cashier"],
      },
      {
        label: "Mouvements de caisse",
        icon: ArrowLeftRightIcon,
        href: "/caisse/mouvements",
        roles: ["cashier"],
      },
      {
        label: "Clôturer la caisse",
        icon: LockIcon,
        href: "/caisse?action=cloturer",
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
        label: "Licences",
        icon: KeyRoundIcon,
        href: "/licenses",
        roles: ["superadmin", "admin"],
      },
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
    items: [{ label: "Mon profil", icon: UserRoundIcon, href: "/profile" }],
  },
]

/** Navigation visible pour un rôle et les permissions de l'utilisateur. */
export function getNavigationForRole(
  role: ApiRole | undefined,
  canAccessPermissions: (
    permissions: string[],
    requireAllPermissions: boolean
  ) => boolean
): TAppSidebarGroup[] {
  if (!role) return []
  const activeRole = role

  function filterItem(
    item: TAppSidebarGroup["items"][number]
  ): TAppSidebarGroup["items"][number] | null {
    if (item.roles && !item.roles.includes(activeRole)) return null
    if (
      item.permissions?.length &&
      !canAccessPermissions(
        item.permissions,
        item.requireAllPermissions ?? false
      )
    ) {
      return null
    }

    const children = item.children
      ?.map(filterItem)
      .filter(
        (child): child is TAppSidebarGroup["items"][number] => child !== null
      )
    if (item.children && !children?.length) return null
    return item.children ? { ...item, children } : item
  }

  const groups =
    activeRole === "admin"
      ? appNavigation.filter((group) => group.label !== "Pilotage")
      : appNavigation

  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .map(filterItem)
        .filter(
          (item): item is TAppSidebarGroup["items"][number] => item !== null
        ),
    }))
    .filter((group) => group.items.length > 0)
}

/** Vérifie que le chemin courant correspond à une entrée visible du menu. */
export function isSidebarRoute(
  groups: TAppSidebarGroup[],
  pathname: string,
  search: string
): boolean {
  const currentQuery = new URLSearchParams(search)

  function matchesItem(item: TAppSidebarGroup["items"][number]): boolean {
    if (item.href && !item.href.startsWith("#")) {
      const separator = item.href.indexOf("?")
      const hrefPath = separator < 0 ? item.href : item.href.slice(0, separator)
      const hrefQuery = separator < 0 ? "" : item.href.slice(separator + 1)

      if (hrefPath === pathname) {
        const requiredQuery = new URLSearchParams(hrefQuery)
        if (
          [...requiredQuery.entries()].every(
            ([key, value]) => currentQuery.get(key) === value
          )
        ) {
          return true
        }
      }
    }

    return item.children?.some(matchesItem) ?? false
  }

  return groups.some((group) => group.items.some(matchesItem))
}
