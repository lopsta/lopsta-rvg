import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { AppShell } from "../../src/renderer/app/AppShell.jsx";
import { BillingProvider } from "../../src/renderer/features/billing/state/BillingProvider.jsx";
import { routeDefinitions } from "../../src/renderer/routes/routeDefinitions.js";
import { createLopstaTheme } from "../../src/renderer/theme/createLopstaTheme.js";

afterEach(cleanup);

it("opens the help page from the toolbar and navigates its contents", async () => {
  const router = createMemoryRouter([
    { path: "/", element: <AppShell />, children: routeDefinitions },
  ]);
  render(
    <ThemeProvider theme={createLopstaTheme()}>
      <BillingProvider>
        <RouterProvider router={router} />
      </BillingProvider>
    </ThemeProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Hilfe öffnen" }));
  const contents = await screen.findByRole("navigation", { name: "Inhaltsverzeichnis" });
  expect(screen.getByRole("article", { name: "Die erste Abrechnung" })).toBeVisible();
  const link = within(contents).getByRole("link", { name: "Speichern, Import und Export" });
  fireEvent.click(link);
  expect(
    await screen.findByRole("article", { name: "Speichern, Import und Export" }),
  ).toBeVisible();
  expect(link).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("heading", { name: "Arbeitsstand sichern" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Dashboard öffnen" }));
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeVisible();
});
