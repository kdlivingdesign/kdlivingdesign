import { defineConfig } from "vite";
import vinext from "vinext";
import { sharedConfig } from "./next.config.mjs";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: { "@cms/runtime": fileURLToPath(new URL("./cms/server/hosted.mjs", import.meta.url)) },
  },
  plugins: [
    {
      name: "kd-cms-worker-runtime",
      enforce: "pre",
      transform(_code, id) {
        if (id.replaceAll("\\", "/").endsWith("/cms/server/local.mjs"))
          return 'export { getRuntime, usesBundledCatalog } from "./hosted.mjs";';
      },
    },
    // Cloudflare applies bundled file headers at the static asset layer.
    vinext({ nextConfig: sharedConfig }),
    cloudflare({
      viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
      config: {
        name: "kd-home-design",
        main: "./worker/index.mjs",
        compatibility_date: "2026-05-15",
        compatibility_flags: ["nodejs_compat"],
        d1_databases: [
          {
            binding: "DB",
            database_name: "kd-cms",
            database_id: "00000000-0000-4000-8000-000000000000",
          },
        ],
        r2_buckets: [{ binding: "BUCKET", bucket_name: "kd-media" }],
      },
    }),
  ],
});
