import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

// Se ejecuta con Node antes de poder importar paquetes del proyecto.
export function installIfNeeded(dir, required) {
  const marker = resolve(dir, "node_modules/.smarter-lock");
  const key = createHash("sha256")
    .update(readFileSync(resolve(dir, "package-lock.json")))
    .update(process.platform + process.arch + process.versions.modules)
    .digest("hex");
  const installed = required.every((file) => existsSync(resolve(dir, "node_modules", file)));
  if (installed && (!existsSync(marker) || readFileSync(marker, "utf8") === key)) return;

  console.log("Preparando dependencias en", dir);
  execFileSync(process.execPath, [
    process.env.npm_execpath, "ci", "--include=dev", "--include=optional",
    "--no-audit", "--no-fund",
  ], { cwd: dir, stdio: "inherit" });
  writeFileSync(marker, key);
}

if (process.argv[2] === "client") {
  installIfNeeded(process.cwd(), ["vite/bin/vite.js", "react", "@vitejs/plugin-react"]);
}
