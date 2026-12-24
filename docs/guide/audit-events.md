# Audit Events

Sensored can emit structured audit events for every PII detection, giving you a
compliance trail without exposing the original sensitive values.

## How it works

When you configure an `auditSink` on your `RedactorConfig`, sensored emits one
`AuditEvent` per detection after redaction completes. Each event contains only
metadata — the rule that fired, the entity type, the action taken, the match
position, and the replacement. The original PII value is **never** included.

```ts
import { createRedactor, type AuditEvent, type AuditSink } from "sensored";

const consoleSink: AuditSink = {
  write(event: AuditEvent) {
    console.log(JSON.stringify(event));
  },
};

const redactor = createRedactor({
  rules: { email: { action: "redact" } },
  auditSink: consoleSink,
});

redactor.redact("Contact alice@example.com");
// Console: {"ruleId":"email","entityType":"email","action":"redact",
//   "reasons":["email.ascii_dot_atom","email.dns_domain"],
//   "start":8,"end":25,"replacement":"[EMAIL]","timestamp":1712345678901}
```

## AuditEvent interface

```ts
interface AuditEvent {
  readonly ruleId: string;
  readonly entityType: string;
  readonly action: "redact" | "mask" | "format-preserve" | "token-replace" | "remove";
  readonly reasons: readonly string[];
  readonly start: number;
  readonly end: number;
  readonly replacement: string;
  readonly timestamp: number;
}
```

- **`ruleId`** — The detector rule that matched (e.g. `"email"`, `"us_ssn"`).
- **`entityType`** — The entity category (e.g. `"email"`, `"phone"`).
- **`action`** — The winning action for the detection group.
- **`reasons`** — Why the detector matched (detector-specific reason codes).
- **`start` / `end`** — Character offsets of the match in the original text.
- **`replacement`** — The replacement text that was substituted.
- **`timestamp`** — Unix epoch milliseconds.

## AuditSink interface

```ts
interface AuditSink {
  write(event: AuditEvent): void;
  flush?(): Promise<void>;
  close?(): Promise<void>;
}
```

- **`write()`** — Synchronous fire-and-forget. Buffer internally if you need
  batching.
- **`flush()`** — Optional. Flush any buffered events to the backend.
- **`close()`** — Optional. Release resources (connections, file handles).

Sink errors are swallowed by the pipeline — audit logging never breaks
redaction.

## Using audit sinks with streaming

Audit sinks also receive streaming detections. Set the sink in the redactor
configuration or override it for an individual stream in `StreamOptions`.

```ts
import { createRedactor } from "sensored";

const redactor = createRedactor({
  rules: { email: { action: "redact" } },
  auditSink: consoleSink,
});

async function* textAsStream() {
  yield "Contact alice@";
  yield "example.com";
}

for await (const event of redactor.stream(textAsStream())) {
  if (event.type === "text") {
    process.stdout.write(event.text);
  }
}
```

Stream offsets are absolute (relative to the full input), not per-chunk.

With a sink configured, sensored collects the detection metadata internally.
The stream still emits text events by default. Set `report: true` to receive
detection events directly from the stream.

## Built-in audit sinks

The `sensored` package provides three audit sinks:

- **`OtelAuditSink`** — Emits events as OpenTelemetry log records with trace
  correlation.
- **`OtelMetricsSink`** — Increments OTEL counters per detection.
- **`CompositeAuditSink`** — Fans out to multiple sinks.

See the [OTEL Audit Sinks](./otel-audit-sinks) guide for details.
