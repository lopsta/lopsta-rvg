import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

/** Runs a bounded smoke test against the production renderer in development or a packaged app. */
export function runElectronSmoke(executable, args = []) {
  const smokeData = fs.mkdtempSync(path.join(os.tmpdir(), "lopsta-rvg-smoke-"));
  const cleanup = () =>
    fs.rmSync(smokeData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  const env = { ...process.env, NODE_ENV: "production", LOPSTA_SMOKE_DATA_DIR: smokeData };
  delete env.LOPSTA_DEV_SERVER_URL;
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(executable, [...args, "--cosmos-e2e"], {
    stdio: "inherit",
    shell: false,
    windowsHide: true,
    env,
  });
  const timer = setTimeout(() => {
    console.error("E2E: process timed out.");
    process.exitCode = 1;
    child.kill();
  }, 45000);
  child.once("error", (error) => {
    clearTimeout(timer);
    console.error(error);
    process.exitCode = 1;
    cleanup();
  });
  child.once("exit", (code) => {
    clearTimeout(timer);
    process.exitCode = process.exitCode || (code ?? 1);
    cleanup();
  });
}
