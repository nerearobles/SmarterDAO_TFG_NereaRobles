import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = fileURLToPath(new URL("../src/api/", import.meta.url));

// Load the current production modules, replacing only the persistence boundary.
export async function loadCurrentService(filename, repositoryKey) {
  const cache = new Map();
  const toURL = (source) =>
    "data:text/javascript;base64," + Buffer.from(source).toString("base64");

  async function moduleURL(file) {
    if (cache.has(file)) return cache.get(file);

    if (file === path.join(apiRoot, "repositories/projects.js")) {
      const source = `
        const harness = globalThis[${JSON.stringify(repositoryKey)}];
        export const projects = harness.repo || harness;
        export const transaction = harness.transaction
          ? work => harness.transaction(work)
          : work => work(projects);
      `;
      const url = toURL(source);
      cache.set(file, url);
      return url;
    }

    let source = await fs.readFile(file, "utf8");
    const imports = [...source.matchAll(/from\s+(["'])(\.[^"']+)\1/g)];
    for (const item of imports) {
      const dependency = await moduleURL(path.resolve(path.dirname(file), item[2]));
      source = source.replace(item[0], `from ${JSON.stringify(dependency)}`);
    }
    const url = toURL(source);
    cache.set(file, url);
    return url;
  }

  return import(await moduleURL(path.join(apiRoot, "services", filename)));
}
