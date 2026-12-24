# OpenTelemetry redaction processors

The span and log processors create a redactor once and forward redacted copies
of records to their delegate. Span redaction runs at `onEnd`. Log redaction
runs at `onEmit`. `redaction-utils.ts` shares attribute filtering, traversal,
and record cloning. `RedactionConfig`, `redactAttributes`, and
`shouldRedactAttribute` are public through `sensored/observability`.
`cloneWithOverrides` is internal.
