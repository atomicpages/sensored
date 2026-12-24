import { defineConfig } from "tsdown";

const kmsExports: Record<string, string> = {
  "./vault/kms/aws-kms": "./vault/kms/aws",
  "./vault/kms/azure-key-vault": "./vault/kms/azure",
  "./vault/kms/gcp-kms": "./vault/kms/gcp",
  "./vault/kms/hashicorp-vault": "./vault/kms/hashicorp",
  "./vault/kms/workos-ekm": "./vault/kms/workos",
};

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/session.ts",
    "src/observability.ts",
    "src/audit/composite.ts",
    "src/audit/otel-metrics.ts",
    "src/audit/otel.ts",
    "src/langfuse/mask.ts",
    "src/otel/log-processor.ts",
    "src/otel/span-processor.ts",
    "src/vault/index.ts",
    "src/vault/kms/index.ts",
    "src/vault/kms/aws-kms.ts",
    "src/vault/kms/azure-key-vault.ts",
    "src/vault/kms/gcp-kms.ts",
    "src/vault/kms/hashicorp-vault.ts",
    "src/vault/kms/workos-ekm.ts",
    "src/adapters/openai.ts",
    "src/adapters/anthropic.ts",
    "src/loggers/bunyan.ts",
    "src/loggers/log4js.ts",
    "src/loggers/morgan.ts",
    "src/loggers/pino.ts",
    "src/loggers/winston.ts",
    "src/loggers/console.ts",
    "cli/index.ts",
    "cli/config.ts",
  ],
  format: "esm",
  dts: true,
  exports: {
    customExports(generated) {
      const clean: Record<string, string> = {};

      for (const [key, value] of Object.entries(generated)) {
        if (key === "./src") {
          clean["."] = value;
        } else if (key.startsWith("./src/")) {
          const subpath = `./${key.slice(6)}`;
          clean[kmsExports[subpath] ?? subpath] = value;
        } else {
          clean[key] = value;
        }
      }

      return clean;
    },
  },
  target: "es2022",
  unbundle: true,
  publint: true,
  attw: true,
  clean: true,
  sourcemap: true,
});
