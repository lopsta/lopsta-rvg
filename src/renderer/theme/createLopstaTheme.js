import { createTheme } from "@mui/material/styles";
import { lopstaPalette } from "./lopstaPalette.js";
import { lopstaTypography } from "./lopstaTypography.js";
import { lopstaLayoutTokens } from "./lopstaLayoutTokens.js";
import { createLopstaComponentOverrides } from "./lopstaComponentOverrides.js";

/** Creates the single Lopsta application theme. */
export function createLopstaTheme() {
  const base = createTheme({
    lopsta: { palette: lopstaPalette, layout: lopstaLayoutTokens },
    palette: {
      mode: "light",
      primary: {
        main: lopstaPalette.brand.red,
        dark: lopstaPalette.brand.redDark,
        light: lopstaPalette.brand.redSoft,
        contrastText: lopstaPalette.neutral.white,
      },
      background: {
        default: lopstaPalette.neutral.workbench,
        paper: lopstaPalette.neutral.paperRaised,
      },
      text: {
        primary: lopstaPalette.neutral.textPrimary,
        secondary: lopstaPalette.neutral.textSecondary,
        disabled: lopstaPalette.neutral.textMuted,
      },
      divider: lopstaPalette.neutral.border,
    },
    typography: lopstaTypography,
    shape: { borderRadius: 4 },
    spacing: 8,
  });
  return createTheme(base, { components: createLopstaComponentOverrides(base) });
}
