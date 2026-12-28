const path = require("node:path");
const { createRequire } = require("node:module");

const root = path.resolve(__dirname, "..");
const projectRequire = createRequire(path.join(root, "package.json"));
const esbuild = require("esbuild");

exports.loadCurrentModule = async (entry, prismaGlobalKey) => {
  const bundle = await esbuild.build({
    entryPoints: [path.join(root, "src/api", entry)],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    packages: "external",
    plugins: [
      {
        name: "test-database",
        setup(build) {
          build.onLoad({ filter: /[\\/]lib[\\/]prisma\.js$/ }, () => ({
            contents: `export default globalThis[${JSON.stringify(prismaGlobalKey)}];`,
            loader: "js",
          }));
        },
      },
    ],
  });
  const module = { exports: {} };
  new Function("require", "module", "exports", bundle.outputFiles[0].text)(
    projectRequire,
    module,
    module.exports,
  );
  return module.exports;
};
