// @vitest-environment node
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it, vi } from "vitest";

describe("sandboxed preload bundle", () => {
  it("exposes the IPC bridge using only Electron's sandbox require", async () => {
    const result = await build({
      configFile: fileURLToPath(new URL("../../vite.preload.config.js", import.meta.url)),
      logLevel: "silent",
      build: { write: false },
    });
    const outputs = (Array.isArray(result) ? result : [result]).flatMap((item) => item.output);
    const chunks = outputs.filter((item) => item.type === "chunk");
    expect(chunks).toHaveLength(1);
    const exposed = {};
    const invoke = vi.fn().mockResolvedValue({ META: { STATUS: "OK" } });
    vm.runInNewContext(chunks[0].code, {
      require(name) {
        if (name !== "electron") throw new Error(`Sandbox forbids ${name}`);
        return {
          contextBridge: {
            exposeInMainWorld: (key, value) => {
              exposed[key] = value;
            },
          },
          ipcRenderer: { invoke },
        };
      },
    });
    const message = { META: { ENDPOINT: { ROUTE: "app.runtimeInfo" } } };
    await exposed.lopsta.ipc.invoke(message);
    expect(invoke).toHaveBeenCalledWith("lopsta:ipc", message);
    expect(() => exposed.lopsta.ipc.invoke(null)).toThrow("Invalid Lopsta IPC message");
    expect(Object.keys(exposed.lopsta)).toEqual(["ipc"]);
  });
});
