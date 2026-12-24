# Audit sinks

The sinks consume the core `AuditEvent` and `AuditSink` contracts in
`../audit.ts`. `otel.ts` emits log records and loads the optional
`@opentelemetry/api` peer for trace correlation. `otel-metrics.ts` counts
detections by rule, entity type, and action. Both work with minimal provider
interfaces. `composite.ts` forwards events and lifecycle calls to multiple
sinks and isolates a sink's failures.
