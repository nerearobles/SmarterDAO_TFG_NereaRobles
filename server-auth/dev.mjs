import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { installIfNeeded } from "../dev-deps.mjs";

function prisma(...args) {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], {
    stdio: "inherit",
  });
}

async function start() {
  installIfNeeded(process.cwd(), ["nodemon/bin/nodemon.js", "prisma/build/index.js", "express", "@prisma/client"]);
  const manual = existsSync(".env") || Boolean(process.env.DATABASE_URL);
  if (!manual) {
    const { startLocalDb } = await import("./dev-db/local.mjs");
    startLocalDb(prisma);
  } else {
    console.log("Configuración propia. No se modificarán la base de datos ni el archivo .env.");
    if (!existsSync("node_modules/.prisma/client/schema.prisma")) prisma("generate");
  }

  const server = spawn(process.execPath, [
    "node_modules/nodemon/bin/nodemon.js", "--watch", "src", "src/index.js",
  ], { stdio: "inherit" });
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.once(signal, () => server.kill(signal));
  }
  server.on("exit", (code) => { process.exitCode = code ?? 0; });
}

start().catch((error) => {
  console.error("No se pudo iniciar Smarter DAO.", error.message);
  process.exitCode = 1;
});
