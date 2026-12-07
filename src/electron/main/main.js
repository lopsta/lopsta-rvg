import { app } from "electron";
import { bootstrapApp } from "./bootstrap/bootstrapApp.js";

if (process.argv.includes("--cosmos-e2e") && process.env.LOPSTA_SMOKE_DATA_DIR) {
  app.setPath("userData", process.env.LOPSTA_SMOKE_DATA_DIR);
}
if (!app.requestSingleInstanceLock()) {
  app.exit(process.argv.includes("--cosmos-e2e") ? 1 : 0);
} else {
  if (process.argv.includes("--cosmos-e2e")) {
    setTimeout(() => {
      console.error("E2E: application startup timed out.");
      app.exit(1);
    }, 30000).unref();
  }
  app
    .whenReady()
    .then(bootstrapApp)
    .catch((error) => {
      console.error("Application startup failed:", error);
      app.exit(1);
    });
}
