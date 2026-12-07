import { createElement } from "react";
import {
  AlertIcon,
  CheckedIcon,
  ChevronDownIcon,
  CloseIcon,
  IndeterminateIcon,
  SuccessIcon,
  UncheckedIcon,
  WarningIcon,
} from "../icons/index.js";
/** Creates shared MUI component overrides from an already initialized theme. */
export function createLopstaComponentOverrides(theme) {
  return {
    MuiAlert: {
      defaultProps: {
        iconMapping: {
          error: createElement(AlertIcon, { fontSize: "inherit" }),
          info: createElement(AlertIcon, { fontSize: "inherit" }),
          success: createElement(SuccessIcon, { fontSize: "inherit" }),
          warning: createElement(WarningIcon, { fontSize: "inherit" }),
        },
        slots: { closeIcon: CloseIcon },
      },
    },
    MuiSelect: { defaultProps: { IconComponent: ChevronDownIcon } },
    MuiCheckbox: {
      defaultProps: {
        icon: createElement(UncheckedIcon),
        checkedIcon: createElement(CheckedIcon),
        indeterminateIcon: createElement(IndeterminateIcon),
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiCssBaseline: {
      styleOverrides: {
        body: { margin: 0, backgroundColor: theme.palette.background.default },
        "*:focus-visible": { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 2 },
      },
    },
  };
}
