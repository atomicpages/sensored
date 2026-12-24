# OpenTelemetry Audit Sinks

The `sensored` package provides OpenTelemetry audit sinks that
emit detection events to your observability backend as log records or metrics.

## OtelAuditSink

`OtelAuditSink` emits each `AuditEvent` as an OTEL log record with trace
correlation. This gives you a searchable audit trail of PII detections in your
log backend.

### Installation

```bash
bun add sensored @opentelemetry/api @opentelemetry/sdk-logs
```

### Setup

```ts
import { OtelAuditSink } from "sensored/audit/otel";
import { createRedactor } from "sensored";
import {
  ConsoleLogRecordExporter,
  LoggerProvider,
  SimpleLogRecordProcessor,
} from "@opentelemetry/sdk-logs";

const loggerProvider = new LoggerProvider({
  processors: [new SimpleLogRecordProcessor({ exporter: new ConsoleLogRecordExporter() })],
});

const auditSink = new OtelAuditSink({
  provider: loggerProvider,
});

const redactor = createRedactor({
  rules: { email: { action: "redact" } },
  auditSink,
});

redactor.redact("Contact alice@example.com");
// Log record emitted with severity 9 (INFO)
// Attributes: ruleId, entityType, action, reasons, start, end, replacement, timestamp
```

### Trace correlation

When a span is active, `OtelAuditSink` automatically attaches `traceId` and
`spanId` to each log record via `@opentelemetry/api`. This lets you correlate
PII detections with the request that triggered them.

## OtelMetricsSink

`OtelMetricsSink` increments an OTEL counter per detection, giving you
dashboards and alerts for PII detections in your metrics backend.

```bash
bun add sensored @opentelemetry/sdk-metrics
```

### Setup

```ts
import { OtelMetricsSink } from "sensored/audit/otel-metrics";
import { createRedactor } from "sensored";
import {
  ConsoleMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";

const meterProvider = new MeterProvider({
  readers: [
    new PeriodicExportingMetricReader({ exporter: new ConsoleMetricExporter() }),
  ],
});

const metricsSink = new OtelMetricsSink({
  provider: meterProvider,
});

const redactor = createRedactor({
  rules: { email: { action: "redact" } },
  auditSink: metricsSink,
});

redactor.redact("Contact alice@example.com");
// Counter "sensored.detections" incremented by 1
// Attributes: { entityType: "email", action: "redact", ruleId: "email" }
```

### Metrics emitted

| Metric | Type | Description | Attributes |
|--------|------|-------------|------------|
| `sensored.detections` | Counter | Count of PII detections | `entityType`, `action`, `ruleId` |

## CompositeAuditSink

Use `CompositeAuditSink` to send events to multiple sinks simultaneously:

```ts
import { OtelAuditSink } from "sensored/audit/otel";
import { OtelMetricsSink } from "sensored/audit/otel-metrics";
import { CompositeAuditSink } from "sensored/audit/composite";

const compositeSink = new CompositeAuditSink({
  sinks: [
    new OtelAuditSink({ provider: loggerProvider }),
    new OtelMetricsSink({ provider: meterProvider }),
  ],
});

const redactor = createRedactor({
  rules: { email: { action: "redact" } },
  auditSink: compositeSink,
});
```

The composite sink isolates failures so other sinks can still receive events.

## Duck-typed providers

The sinks accept any providers that implement these minimal interfaces:

```ts
interface LoggerProviderLike {
  getLogger(name: string, version?: string): LoggerLike;
  forceFlush?(): Promise<void>;
  shutdown?(): Promise<void>;
}

interface MeterProviderLike {
  getMeter(name: string, version?: string): MeterLike;
  forceFlush?(): Promise<void>;
  shutdown?(): Promise<void>;
}
```

`sensored/observability` also exports both OpenTelemetry sinks, the composite
sink, and their option and provider types.
