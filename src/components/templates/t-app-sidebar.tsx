import type { ReactNode } from "react"
import { Link, useLocation } from "react-router-dom"
import { LogOutIcon, type LucideIcon } from "lucide-react"
import { AtomIcon } from "@/components/atoms"
import { MThemeToggle } from "@/components/molecules"
import { Button } from "@/components/ui/button"
import type { ApiRole } from "@/types/api"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

// Coquille applicative des pages authentifiées : navigation, en-tête et contenu.

export type TAppSidebarItem = {
  label: string
  icon: LucideIcon
  /** Route interne (`/…`) ou ancre (`#…`). */
  href?: string
  /** Rôles autorisés à voir l'entrée (tous les rôles si absent). */
  roles?: ApiRole[]
  /** Codes POS requis (au moins un, sauf `requireAllPermissions`). */
  permissions?: string[]
  requireAllPermissions?: boolean
  /** Sous-pages regroupées sous une entrée de navigation. */
  children?: TAppSidebarItem[]
}

export type TAppSidebarGroup = {
  label?: string
  items: TAppSidebarItem[]
}

export type TAppSidebarProps = {
  brand: string
  groups: TAppSidebarGroup[]
  children: ReactNode
  footer?: ReactNode
  user?: { name: string; role: string; href?: string }
  onLogout?: () => void
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function TAppSidebar(props: TAppSidebarProps) {
  return (
    <div className="flex min-h-dvh w-full">
      <SidebarProvider>
        <TAppSidebarContent {...props} />
      </SidebarProvider>
    </div>
  )
}

function TAppSidebarContent({
  brand,
  groups,
  children,
  footer,
  user,
  onLogout,
}: TAppSidebarProps) {
  const { pathname, search } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()

  function closeMobileSidebar() {
    if (isMobile) setOpenMobile(false)
  }

  function isActive(href: string): boolean {
    const [targetPath, targetSearch = ""] = href.split("?")
    if (targetPath !== pathname) return false
    if (!targetSearch) return true

    const currentParams = new URLSearchParams(search)
    const targetParams = new URLSearchParams(targetSearch)
    return [...targetParams].every(
      ([key, value]) => currentParams.get(key) === value,
    )
  }

  const userSummary = user ? (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
        {initials(user.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">{user.role}</p>
      </div>
    </>
  ) : null

  return (
    <>
      <Sidebar>
        <SidebarHeader className="border-b border-sidebar-border px-4 py-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link to="/" onClick={closeMobileSidebar}>
                  <AtomIcon name="layers" className="size-5 text-primary" />
                  <span className="font-medium">{brand}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="gap-1 px-2 py-3">
          {groups.map((group, index) => (
            <SidebarGroup
              className="px-2 py-1.5"
              key={group.label ?? `group-${index}`}
            >
              {group.label ? (
                <SidebarGroupLabel className="px-2 text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </SidebarGroupLabel>
              ) : null}
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const content = (
                      <>
                        <Icon />
                        <span>{item.label}</span>
                      </>
                    )

                    return (
                      <SidebarMenuItem key={item.label}>
                        {item.children?.length ? (
                          <>
                            <SidebarMenuButton
                              asChild
                              className={isMobile ? "h-11" : undefined}
                            >
                              <div>{content}</div>
                            </SidebarMenuButton>
                            <SidebarMenuSub>
                              {item.children.map((child) =>
                                child.href ? (
                                  <SidebarMenuSubItem key={child.label}>
                                    <SidebarMenuSubButton
                                      asChild
                                      isActive={isActive(child.href)}
                                    >
                                      <Link
                                        to={child.href}
                                        onClick={closeMobileSidebar}
                                      >
                                        <span>{child.label}</span>
                                      </Link>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                ) : null,
                              )}
                            </SidebarMenuSub>
                          </>
                        ) : item.href ? (
                          <SidebarMenuButton
                            asChild
                            isActive={isActive(item.href)}
                            className={isMobile ? "h-11" : undefined}
                          >
                            {item.href.startsWith("/") ? (
                              <Link to={item.href} onClick={closeMobileSidebar}>
                                {content}
                              </Link>
                            ) : (
                              <a href={item.href} onClick={closeMobileSidebar}>
                                {content}
                              </a>
                            )}
                          </SidebarMenuButton>
                        ) : null}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        {user || onLogout ? (
          <SidebarFooter className="border-t border-sidebar-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {user?.href ? (
              <Link
                to={user.href}
                onClick={closeMobileSidebar}
                className="flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                {userSummary}
              </Link>
            ) : user ? (
              <div className="flex items-center gap-2 px-2 py-1.5">
                {userSummary}
              </div>
            ) : null}
            {onLogout ? (
              <Button
                variant="outline"
                size="sm"
                className="h-10 w-full justify-start gap-2"
                onClick={onLogout}
              >
                <LogOutIcon className="size-4" />
                Déconnexion
              </Button>
            ) : null}
          </SidebarFooter>
        ) : null}
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-13.75 items-center justify-between gap-4 border-b bg-card px-3 py-2 sm:px-6">
          <SidebarTrigger className="shrink-0 [&_svg]:size-5!" />
          <MThemeToggle />
        </header>
        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
        {footer ? (
          <footer className="min-h-10 border-t bg-card px-3 text-sm text-muted-foreground sm:px-6">
            <div className="flex min-h-10 items-center">{footer}</div>
          </footer>
        ) : null}
      </div>
    </>
  )
}
