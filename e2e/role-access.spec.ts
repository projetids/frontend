import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"

type AppRole = "superadmin" | "admin" | "cashier"

type Credentials = {
  email: string
  password: string
}

const API_URL = (
  process.env.E2E_API_URL ??
  process.env.VITE_API_URL ??
  "http://127.0.0.1:3000/api/v1"
).replace(/\/$/, "")

function credentialsFor(role: AppRole): Credentials {
  const prefix = `E2E_${role.toUpperCase()}`
  return {
    email: process.env[`${prefix}_EMAIL`] ?? "",
    password: process.env[`${prefix}_PASSWORD`] ?? "",
  }
}

function requireCredentials(role: AppRole) {
  const credentials = credentialsFor(role)
  test.skip(
    !credentials.email || !credentials.password,
    `Configure E2E_${role.toUpperCase()}_EMAIL et E2E_${role.toUpperCase()}_PASSWORD dans l'environnement local.`
  )
  return credentials
}

async function login(page: Page, request: APIRequestContext, role: AppRole) {
  const credentials = requireCredentials(role)
  await page.goto("/login")
  await page.getByLabel("Adresse e-mail").fill(credentials.email)
  await page.getByLabel("Mot de passe").fill(credentials.password)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/)

  const token = await page.evaluate(() =>
    localStorage.getItem("ids.access_token")
  )
  expect(token, "le login doit enregistrer un jeton d'accès").toBeTruthy()
  const profileResponse = await request.get(`${API_URL}/auth/profile`, {
    headers: { Authorization: `Bearer ${token!}` },
  })
  expect(profileResponse.status()).toBe(200)
  const profile = await profileResponse.json()
  expect(profile.data?.role).toBe(role)
  return { token: token! }
}

async function expectRedirectToProfile(page: Page, path: string) {
  await page.goto(path)
  await expect(page).toHaveURL(/\/profile(?:\?|$)/)
}

test.describe.configure({ mode: "serial" })

test.afterEach(async ({ page, request }) => {
  if (!page.url().startsWith("http")) return
  const session = await page
    .evaluate(() => ({
      token: localStorage.getItem("ids.access_token"),
      sessionId: localStorage.getItem("ids.session_id"),
    }))
    .catch(() => null)

  if (!session?.token || !session.sessionId) return
  const response = await request.post(`${API_URL}/auth/logout-session`, {
    headers: { Authorization: `Bearer ${session.token}` },
    data: { session_id: session.sessionId },
  })
  expect(response.status(), "la session E2E doit être révoquée").toBe(200)
  await page.evaluate(() => {
    for (const key of [
      "ids.access_token",
      "ids.refresh_token",
      "ids.session_id",
      "ids.user",
    ]) {
      localStorage.removeItem(key)
    }
  })
})

test("superadmin : tableau de bord, validation et restrictions d'interface", async ({
  page,
  request,
}) => {
  const { token } = await login(page, request, "superadmin")

  await page.goto("/dashboard")
  await expect(
    page.getByRole("heading", { name: "Tableau de bord", level: 1 })
  ).toBeVisible()
  await expect(page.getByText("Tableau de bord superadmin")).toBeVisible()

  await page.goto("/validation")
  await expect(
    page.getByRole("heading", { name: "Validation des comptes", level: 1 })
  ).toBeVisible()
  await expect(page.getByText("Créer un compte admin")).toBeVisible()

  await expect(
    (
      await request.get(`${API_URL}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).status()
  ).toBe(200)
  await expectRedirectToProfile(page, "/articles")
  await expectRedirectToProfile(page, "/caisse")
})

test("admin : modules de gestion, suivi des ventes et accès directs masqués du menu", async ({
  page,
  request,
}) => {
  const { token } = await login(page, request, "admin")

  await page.goto("/ventes?tab=comptant")
  await expect(
    page.getByRole("heading", { name: "Suivi des ventes", level: 1 })
  ).toBeVisible()
  await expect(page.getByText("Pilotage", { exact: true })).toHaveCount(0)
  await expect(page.getByText("Actualiser", { exact: true })).toHaveCount(0)

  const adminRoutes = [
    "/validation",
    "/suppliers",
    "/article-families",
    "/articles",
    "/depots",
    "/stocks/etat",
    "/stocks/mouvements",
    "/stocks/bon-entree",
    "/stocks/bon-sortie",
    "/inventaires",
    "/achats/commandes",
    "/achats/receptions",
    "/achats/factures",
    "/achats/rapports",
    "/ventes/commandes",
    "/ventes/livraisons",
    "/ventes/factures",
    "/ventes/rapports",
    "/ventes/ca-par-famille",
    "/ventes/ca-par-article",
    "/point-of-sales",
    "/user-permissions",
    "/palettes",
    "/profile",
  ]

  for (const path of adminRoutes) {
    await page.goto(path)
    await expect(page, `la route admin ${path} doit être accessible`).toHaveURL(
      new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\?.*)?$`)
    )
  }

  const usersResponse = await request.get(`${API_URL}/auth/users`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(usersResponse.status()).toBe(200)

  const permissionsResponse = await request.get(
    `${API_URL}/auth/profile/permissions`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  expect(permissionsResponse.status()).toBe(200)
  const permissions = (await permissionsResponse.json()).data?.flags ?? {}
  for (const [path, code] of [
    ["/clients", "A09"],
    ["/transferts", "A05"],
    ["/split-articles", "A33"],
  ] as const) {
    if (permissions[code]) {
      await page.goto(path)
      await expect(page).toHaveURL(new RegExp(`${path}$`))
    } else {
      await expectRedirectToProfile(page, path)
    }
  }

  // L'interface masque Pilotage, mais ces routes restent accessibles par URL.
  await page.goto("/dashboard")
  await expect(
    page.getByRole("heading", { name: "Ventes", level: 1 })
  ).toBeVisible()
  await page.goto("/ventes/rapports")
  await expect(
    page.getByText(
      "Analyse des ventes validées par article, famille, période et caissier."
    )
  ).toBeVisible()
  await expectRedirectToProfile(page, "/caisse")
})

test("caissier : accueil caisse et séparation des modules de gestion", async ({
  page,
  request,
}) => {
  const { token } = await login(page, request, "cashier")

  await expect(
    page.getByRole("heading", { name: "Caisse", level: 1 })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: /ouvrir la caisse|reprendre la session/i })
  ).toBeVisible()

  const permissionsResponse = await request.get(
    `${API_URL}/auth/profile/permissions`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  expect(permissionsResponse.status()).toBe(200)

  const sessionResponse = await request.get(
    `${API_URL}/caisses/session-courante`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  expect(sessionResponse.status()).toBe(200)

  const usersResponse = await request.get(`${API_URL}/auth/users`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(usersResponse.status()).toBe(403)

  await page.goto("/caisse")
  await expect(
    page.getByRole("heading", { name: "Caisse", level: 1 })
  ).toBeVisible()
  await expectRedirectToProfile(page, "/dashboard")
  await expectRedirectToProfile(page, "/ventes")
  await expectRedirectToProfile(page, "/articles")
})
