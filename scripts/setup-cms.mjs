import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";

const filename = path.resolve(".env.local");
if (existsSync(filename)) {
  console.log(
    "Existing .env.local preserved. CMS_BOOTSTRAP_PASSWORD must be set before the first sign-in.",
  );
} else {
  writeFileSync(filename, "CMS_BOOTSTRAP_PASSWORD=" + randomBytes(32).toString("base64url") + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  console.log("Initial dev password saved in .env.local. This file is excluded from Git.");
}
