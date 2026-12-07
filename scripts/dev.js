import { spawn } from "node:child_process";
import electronPath from "electron";
import { build, createServer } from "vite";

await build({ configFile: "vite.preload.config.js" });
const server = await createServer({ configFile: "vite.config.js" });
await server.listen();
const address = server.httpServer?.address();
const port = typeof address === "object" && address ? address.port : 5173;
const devUrl = `http://127.0.0.1:${port}`;

const child = spawn(electronPath, ["."], {
  stdio: "inherit",
  shell: false,
  env: { ...process.env, LOPSTA_DEV_SERVER_URL: devUrl, NODE_ENV: "development" },
});

const stop = async () => {
  if (!child.killed) child.kill();
  await server.close();
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
child.once("exit", async (code) => {
  await server.close();
  process.exitCode = code ?? 0;
});
