import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL(".", import.meta.url));
const scripts = [
  "proposals-postgres.cjs",
  "scope-postgres.cjs",
  "team-postgres.cjs",
  "deliveries-postgres.cjs",
];

let passed = 0;
for (const script of scripts) {
  console.log(`\nIntegración: ${script}`);
  const result = spawnSync(process.execPath, [script], {
    cwd: directory,
    stdio: "inherit",
  });
  if (result.error || result.status !== 0) {
    if (result.error) console.error(result.error.message);
    console.error(`Fallo en ${script}. Se detiene la ejecución.`);
    process.exit(1);
  }
  passed++;
}
console.log(`\nIntegración: ${passed}/${scripts.length} scripts superados.`);
