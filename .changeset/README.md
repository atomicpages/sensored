# Changesets

## How to add a changeset

When you make a change that needs a release, run:

```sh
bunx changeset
```

This will prompt you to:

1. Select the package(s) affected
2. Choose bump type (major, minor, patch)
3. Write a summary of the change

Commit the generated file in `.changeset/` with your change. The release
workflow opens or updates a `chore: version packages` PR with the version
bumps, changelogs, and refreshed Bun lockfile. Merging that PR publishes new
versions to npm and creates GitHub releases. The `sensored` release also
gets the prebuilt CLI binaries.

If npm metadata for the restricted enterprise package requires authentication,
configure `NPM_READ_TOKEN` in the `npm` environment with read-only access to that
package. Publishing uses npm trusted publishing.
