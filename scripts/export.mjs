import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
  stdio: "inherit",
  env: { ...process.env, KD_STATIC_EXPORT: "1" },
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

// On Windows Next 16.4.6 writes nested segment paths, while the client requests
// dot-separated filenames. Expose the same payload at the URL used by Next.
if (process.platform === "win32") {
  const output = fileURLToPath(new URL("../out/", import.meta.url));
  for (const file of await readdir(output, { recursive: true })) {
    if (!file.endsWith(".txt")) continue;
    const parts = file.split(path.sep);
    const segment = parts.findIndex(part => part.startsWith("__next."));
    if (segment < 0 || segment === parts.length - 1) continue;
    const browserPath = path.join(output, ...parts.slice(0, segment), parts.slice(segment).join("."));
    await copyFile(path.join(output, file), browserPath);
  }
}
