import { describe, expect, it } from "vitest";
import { createBrowserWindowOptions } from "../../src/electron/main/windows/browserWindowOptions.js";

describe("BrowserWindow security", () => {
  it("keeps the required Electron trust boundary", () => {
    const options = createBrowserWindowOptions("C:/preload.cjs");
    expect(options.webPreferences.contextIsolation).toBe(true);
    expect(options.webPreferences.nodeIntegration).toBe(false);
    expect(options.webPreferences.sandbox).toBe(true);
    expect(options.webPreferences.webSecurity).toBe(true);
    expect(options.webPreferences.webviewTag).toBe(false);
  });
});
