import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { installIfNeeded } from "../../dev-deps.mjs";

export function startLocalDb(prisma) {
  const platform = process.platform === "win32" ? "windows" : process.platform;
  const pkg = "@embedded-postgres/" + platform + "-" + process.arch;
  const { optionalDependencies } = JSON.parse(readFileSync(join(import.meta.dirname, "package.json")));
  if (!optionalDependencies[pkg]) {
    throw new Error("Plataforma sin PostgreSQL portátil. Sigue la instalación manual del README.");
  }
  const bin = join(pkg, "native", "bin");
  const ext = platform === "windows" ? ".exe" : "";
  installIfNeeded(import.meta.dirname, [join(bin, "pg_ctl" + ext), join(bin, "initdb" + ext)]);
  const run = (command, args) => execFileSync(
    join(import.meta.dirname, "node_modules", bin, command + ext), args,
    { stdio: "inherit", windowsHide: true },
  );

  // Solo el clúster de esta copia, con credenciales distintas en cada equipo.
  const data = ".demo/pgdata";
  const pwFile = ".demo/db-password";
  const port = 55432;
  mkdirSync(".demo", { recursive: true, mode: 0o700 });
  if (!existsSync(data + "/PG_VERSION")) {
    if (!existsSync(pwFile)) {
      writeFileSync(pwFile, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
    }
    console.log("Creando PostgreSQL local para la demostración...");
    run("initdb", ["-D", data, "-U", "postgres", "--pwfile=" + pwFile,
      "--auth=scram-sha-256", "--encoding=UTF8", "--locale=C"]);
  }
  const password = readFileSync(pwFile, "utf8").trim();
  process.env.DATABASE_URL = `postgresql://postgres:${password}@127.0.0.1:${port}/postgres?schema=public`;
  const secret = ".demo/jwt-secret";
  if (!existsSync(secret)) {
    writeFileSync(secret, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  }
  process.env.JWT_SECRET = readFileSync(secret, "utf8").trim();
  process.env.SMARTER_DEMO_LOCAL = "1";
  process.env.PORT = "4000";

  if (!existsSync(".demo/ready") || !existsSync("node_modules/.prisma/client/schema.prisma")) {
    prisma("generate");
  }
  run("pg_ctl", ["start", "-D", data, "-w", "-l", ".demo/postgres.log",
    "-o", `-h 127.0.0.1 -p ${port} -c unix_socket_directories=`]);
  process.once("exit", () => {
    try {
      run("pg_ctl", ["stop", "-D", data, "-m", "fast", "-w"]);
    } catch {
      console.warn("Revisa .demo/postgres.log para comprobar el cierre de PostgreSQL.");
    }
  });

  prisma("migrate", "deploy");
  if (!existsSync(".demo/ready")) {
    execFileSync(process.execPath, ["prisma/seed-demo.cjs"], { stdio: "inherit" });
    writeFileSync(".demo/ready", "v2");
  } else if (readFileSync(".demo/ready", "utf8").trim() === "ok") {
    execFileSync(process.execPath, ["prisma/seed-demo.cjs", "--add-demo-master"], {
      stdio: "inherit",
    });
    writeFileSync(".demo/ready", "v2");
  }
  console.log("Demo local en http://localhost:5173 · Cuentas de prueba en README.md");
}
