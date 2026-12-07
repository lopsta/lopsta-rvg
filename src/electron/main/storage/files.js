import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/** Reads bounded UTF-8 JSON through a single file handle. */
export async function readJson(file) {
  const handle = await fs.open(file, "r");
  try {
    if ((await handle.stat()).size > 10 * 1024 * 1024)
      throw new Error("Die Datei überschreitet 10 MB.");
    return JSON.parse(await handle.readFile("utf8"));
  } finally {
    await handle.close();
  }
}
/** Same-directory replacement: failed writes never truncate an existing document. */
export async function writeJson(file, data) {
  const text = JSON.stringify(data, null, 2) + "\n";
  if (Buffer.byteLength(text) > 10 * 1024 * 1024) throw new Error("Die Datei überschreitet 10 MB.");
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    await fs.writeFile(temporary, text, { flag: "wx" });
    await fs.rename(temporary, file);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}
