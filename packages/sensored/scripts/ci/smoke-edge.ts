const dist = `${import.meta.dir}/../../dist/src`;

await Bun.build({
  entrypoints: [
    `${dist}/index.mjs`,
    `${dist}/session.mjs`,
    `${dist}/adapters/anthropic.mjs`,
    `${dist}/adapters/openai.mjs`,
  ],
  target: "browser",
  plugins: [
    {
      name: "reject-node-imports",
      setup(build) {
        build.onResolve({ filter: /^node:/ }, ({ path, importer }) => {
          throw new Error(`${importer} imports Node-only module ${path}`);
        });
      },
    },
  ],
});

console.log("Browser bundles built without node: imports.");
