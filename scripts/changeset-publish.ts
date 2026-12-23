import { appendFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { $ } from "bun";

const dryRun = process.argv.includes("--dry-run");
const outputPath = process.env.CHANGESETS_OUTPUT;

if (outputPath) {
  await Bun.write(outputPath, "");
}

// Publish the workspace dependency before the package that depends on it.
for (const directory of ["sensored", "enterprise"]) {
  const pkgPath = join("packages", directory);
  const pkg = await Bun.file(join(pkgPath, "package.json")).json();

  if (pkg.private) {
    continue;
  }

  const tag = `${pkg.name}@${pkg.version}`;
  const access = pkg.publishConfig?.access ?? "public";

  if (!dryRun) {
    const url = `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${pkg.version}`;
    const readToken =
      access === "restricted" ? process.env.NPM_READ_TOKEN : undefined;
    const headers = readToken
      ? { Authorization: `Bearer ${readToken}` }
      : undefined;
    const response = await fetch(url, { headers });
    await response.body?.cancel();

    if (response.ok) {
      console.log(`Skipping ${tag}, which is already on npm.`);
      continue;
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
}
