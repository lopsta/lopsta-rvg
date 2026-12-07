import { CssBaseline, ThemeProvider } from "@mui/material";
import { BillingProvider } from "../features/billing/state/BillingProvider.jsx";
import { createLopstaTheme } from "../theme/createLopstaTheme.js";
import { NoticeGate } from "../pages/LicenseNotice.jsx";
import { AppRoutes } from "../routes/AppRoutes.jsx";
const theme = createLopstaTheme();
/** Installs one Lopsta theme and the bounded billing feature context. */
export function AppProviders() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BillingProvider>
        <NoticeGate>
          <AppRoutes />
        </NoticeGate>
      </BillingProvider>
    </ThemeProvider>
  );
}
