# Langfuse Integration

Langfuse is an observability platform for LLM applications. Sensored provides a
mask function adapter that redacts PII before data is sent to Langfuse.

## How it works

Langfuse accepts a `mask` function that transforms input before it is
stored. The `createLangfuseMaskFunction` adapter wraps a sensored redactor and
returns a function compatible with Langfuse's `mask` option.

```ts
import { createLangfuseMaskFunction } from "sensored/langfuse/mask";
import { Langfuse } from "langfuse";

const mask = createLangfuseMaskFunction({
  rules: {
    email: { action: "redact" },
    phone: { action: "redact" },
    us_ssn: { action: "redact" },
  },
});

// Pass to Langfuse client
const langfuse = new Langfuse({
  publicKey: "...",
  secretKey: "...",
  mask,
});
```

All PII detected by sensored's detectors will be redacted before Langfuse
stores the data. The redactor is created once and reused across all calls.

## Supported detectors

The mask function supports built-in presets and synchronous custom detectors.

```ts
const mask = createLangfuseMaskFunction({
  presets: ["pii"],
  rules: {
    email: { action: "redact" },
    phone: { action: "redact" },
    payment_card: { action: "mask" },
    us_ssn: { action: "redact" },
  },
});
```

## Example

```ts
import { createLangfuseMaskFunction } from "sensored/langfuse/mask";
import { Langfuse } from "langfuse";

const mask = createLangfuseMaskFunction({
  rules: {
    email: { action: "redact" },
    phone: { action: "redact" },
  },
});

const langfuse = new Langfuse({
  publicKey: process.env.LANGFUSE_PUBLIC_KEY,
  secretKey: process.env.LANGFUSE_SECRET_KEY,
  mask,
});

const trace = langfuse.trace({
  name: "user-chat",
  input: "My email is alice@example.com, call me at 555-123-4567",
});
// Langfuse stores: "My email is [EMAIL], call me at [PHONE]"
```
