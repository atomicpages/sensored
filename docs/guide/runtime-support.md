# Runtime support

sensored is designed to run anywhere JavaScript runs. The core library has zero
runtime-specific dependencies — no `node:` imports, no Bun built-ins, no
browser-only APIs.

## Supported runtimes

| Runtime            | Supported | CI tested             |
| ------------------ | --------- | --------------------- |
| Node.js 20+        | Yes       | Yes (smoke test)      |
| Bun                | Yes       | Yes (full test suite) |
| Deno               | Yes       | Yes (smoke test)      |
| Browser            | Yes       | Yes (static analysis) |
| Cloudflare Workers | Yes       | Yes (static analysis) |
| Vercel Edge        | Yes       | Yes (static analysis) |

## Importing

### Node.js / Bun

```ts
import { createRedactor } from "sensored";
```

### Deno

```ts
import { createRedactor } from "npm:sensored";
```

### Browser / Edge

```ts
import { createRedactor } from "sensored";
```

Bundlers (Vite, webpack, esbuild) will pick up the ESM build automatically.

## What works everywhere

- `createRedactor()` — synchronous redaction
- `redactValue()` — recursive object traversal
- `redactor.stream()` — streaming redaction
- `restore()` — placeholder restoration
- All 131 built-in detectors
- All 10 presets
- Custom detectors
- Allowlist
- `detectOnly` mode

## Runtime-specific notes

### person_name detector

The `person_name` detector uses `compromise` for NER, which is an optional peer
dependency. Load it explicitly before creating a redactor that enables
`person_name`:

```ts
import { createRedactor, preloadPersonNameDetector } from "sensored";

await preloadPersonNameDetector();

const redactor = createRedactor({
  rules: { person_name: { action: "redact" } },
});
```

The dynamic import runs once, only when requested. If `compromise` is not
installed, preloading rejects with `INVALID_CONFIG`.

### Semantic confirmation

The `semantic` feature uses `@typesafe-ai/sdk` (optional peer dependency). It
requires network access to the TypeSafe API and works in all runtimes that
support `fetch()`.

### Vault and cloud KMS

The vault uses `node:crypto` and requires Node.js 20+ or Bun. Cloud KMS
providers require `sensored` v1.8.0 or later, the corresponding optional SDK,
and network access to the key service. See the [Vault guide](/guide/vault#cloud-kms-providers).

### CLI

The `sensored` CLI is Bun-only. The core library and all adapters work in any
runtime.

## CI verification

The `ci.yml` workflow runs on every push and pull request:

1. **Build** — builds `dist/` with Bun
2. **Node.js** — imports `dist/src/index.mjs` in Node.js 20 and verifies
   redaction works
3. **Deno** — imports `dist/src/index.mjs` in Deno and verifies redaction works
4. **Edge/Browser** — builds browser bundles for the core, session, and adapter
   entry points. The check fails if any of their dependencies imports a
   `node:` module.
