import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { AppRouter } from "./router/index.tsx"
import { MToaster } from "@/components/molecules"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { PaletteProvider } from "@/components/palette-provider.tsx"
import { CurrencyProvider } from "@/components/currency-provider"
import { AuthProvider } from "@/context/auth-context"
import { PermissionsProvider } from "@/context/permissions-context"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <PermissionsProvider>
          <PaletteProvider>
            <CurrencyProvider>
              <AppRouter />
              <MToaster />
            </CurrencyProvider>
          </PaletteProvider>
        </PermissionsProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
)
