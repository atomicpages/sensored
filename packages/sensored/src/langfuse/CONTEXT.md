# Langfuse mask adapter

`mask.ts` exposes `createLangfuseMaskFunction` through `sensored/langfuse/mask`.
The adapter reuses a redactor across calls. It redacts string input directly,
recursively redacts structured input, and serializes structured output as JSON.
The adapter does not import the Langfuse SDK.
