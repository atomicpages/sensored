# Regression tests

Bun tests exercise complete-string output, malformed address rejection, UTF-16
reports, immutable configuration, safe errors and configurable input limits.
Transformation tests cover graphemes, preservation overflow, transitive overlaps,
precedence, replacement conflicts, adjacency, and trusted custom detector
context/span contracts. All custom behavior is tested through createRedactor.
These implementer fixtures are not independent evaluation evidence.

The KMS suites in `vault/kms/` use SDK mocks. The AWS suite runs against
FakeCloud when `KMS_INTEGRATION=1` is set.

Audit tests exercise core event emission and the end-to-end pipeline with
composite, OpenTelemetry logging, and metrics sinks. Separate fixtures cover
OpenTelemetry processors and the Langfuse mask adapter.
