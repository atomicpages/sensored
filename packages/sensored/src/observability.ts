export type { CompositeAuditSinkOptions } from "./audit/composite";
export { CompositeAuditSink } from "./audit/composite";
export type {
  LoggerLike,
  LoggerProviderLike,
  OtelAuditSinkOptions,
} from "./audit/otel";
export { OtelAuditSink } from "./audit/otel";
export type {
  CounterLike,
  MeterLike,
  MeterProviderLike,
  OtelMetricsSinkOptions,
} from "./audit/otel-metrics";
export { OtelMetricsSink } from "./audit/otel-metrics";

export { createLangfuseMaskFunction } from "./langfuse/mask";
export { SensoredLogRecordProcessor } from "./otel/log-processor";
export type { RedactionConfig } from "./otel/redaction-utils";
export {
  redactAttributes,
  shouldRedactAttribute,
} from "./otel/redaction-utils";
export { SensoredSpanProcessor } from "./otel/span-processor";
