import { DashboardPage } from "../pages/DashboardPage.jsx";
import { SettingsPage } from "../pages/SettingsPage.jsx";
import { HelpPage } from "../pages/HelpPage.jsx";
import { createElement } from "react";
import { routePaths } from "./routePaths.js";
import { EditorPage, CalculationPage, NotFoundPage } from "../pages/WorkspacePages.jsx";
export const routeDefinitions = [
  { index: true, element: createElement(DashboardPage) },
  { path: routePaths.home, element: createElement(EditorPage) },
  { path: routePaths.settings, element: createElement(SettingsPage) },
  { path: routePaths.help, element: createElement(HelpPage) },
  { path: routePaths.calculation, element: createElement(CalculationPage) },
  { path: "*", element: createElement(NotFoundPage) },
];
