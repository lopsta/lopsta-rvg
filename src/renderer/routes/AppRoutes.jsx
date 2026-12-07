import { createHashRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "../app/AppShell.jsx";
import { routeDefinitions } from "./routeDefinitions.js";
const router = createHashRouter([{ path: "/", element: <AppShell />, children: routeDefinitions }]);
/** Single central router for the prototype's coordinated working views. */
export function AppRoutes() {
  return <RouterProvider router={router} />;
}
