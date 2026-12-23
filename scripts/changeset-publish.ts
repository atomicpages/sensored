import { appendFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { $ } from "bun";

const dryRun = process.argv.includes("--dry-run");
const outputPath = process.env.CHANGESETS_OUTPUT;

if (outputPath) {
  await Bun.write(outputPath, "");
}

const pkgPath = join("packages", "sensored");
const pkg = await Bun.file(join(pkgPath, "package.json")).json();

const tag = `${pkg.name}@${pkg.version}`;
const access = pkg.publishConfig?.access ?? "public";

if (!dryRun) {
  const url = `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${pkg.version}`;
  const response = await fetch(url);
  await response.body?.cancel();

  if (response.ok) {
    console.log(`Skipping ${tag}, which is already on npm.`);
    process.exit(0);
  }

  if (response.status !== 404) {
    throw new Error(`npm lookup for ${tag} returned HTTP ${response.status}`);
  }
}

const packDir = await mkdtemp(join(tmpdir(), "sensored-release-"));
const dryRunArgs = dryRun ? ["--dry-run"] : [];
console.log(`${dryRun ? "Dry-run publishing" : "Publishing"} ${tag}...`);

try {
  const tarballPath = (
    await $`bun pm pack --destination ${packDir} --quiet`.cwd(pkgPath).text()
  ).trim();
  await $`npm publish ${tarballPath} --access ${access} ${dryRunArgs}`;

  if (!dryRun && outputPath) {
    const event = { type: "git-tag", tag, packageName: pkg.name };
    await appendFile(outputPath, `${JSON.stringify(event)}\n`);
  }
} finally {
  await rm(packDir, { recursive: true, force: true });
}
