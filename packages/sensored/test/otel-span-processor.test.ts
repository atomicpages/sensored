import { describe, expect, it } from "bun:test";
import type { RedactorConfig } from "../src/index";
import type { RedactionConfig } from "../src/observability";
import { SensoredSpanProcessor } from "../src/otel/span-processor";

const testRedactorConfig: RedactorConfig = {
  rules: {
    email: { action: "redact" },
    phone: { action: "redact" },
  },
};

interface MockSpan {
  name: string;
  attributes: Record<string, unknown>;
  [key: string]: unknown;
}

// These fixtures supply the fields the wrapper redacts and omit SDK metadata.
function sdkSpan(
  fixture: MockSpan,
): Parameters<SensoredSpanProcessor["onEnd"]>[0] {
  return fixture as unknown as Parameters<SensoredSpanProcessor["onEnd"]>[0];
}

class MockSpanProcessor {
  onStartCalls: { span: unknown; parentContext: unknown }[] = [];
  onEndCalls: { span: unknown }[] = [];
  forceFlushCalls = 0;
  shutdownCalls = 0;

  onStart(span: unknown, parentContext: unknown): void {
    this.onStartCalls.push({ span, parentContext });
  }

  onEnd(span: unknown): void {
    this.onEndCalls.push({ span });
  }

  forceFlush(): Promise<void> {
    this.forceFlushCalls++;

    return Promise.resolve();
  }

  shutdown(): Promise<void> {
    this.shutdownCalls++;

    return Promise.resolve();
  }
}

describe("SensoredSpanProcessor", () => {
  it("delegates onStart unchanged", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span = { name: "test", attributes: {} };

    const context = {
      getValue: () => undefined,
      setValue: () => context,
      deleteValue: () => context,
    };

    // The onStart path forwards its span and reads no SDK fields.
    const startSpan = span as unknown as Parameters<
      SensoredSpanProcessor["onStart"]
    >[0];
    processor.onStart(startSpan, context);

    expect(mock.onStartCalls.length).toBe(1);
    expect(mock.onStartCalls[0]).toEqual({ span, parentContext: context });
  });

  it("redacts span name and attributes on onEnd", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "operation admin@example.com",
      attributes: {
        email: "user@example.com",
        count: 42,
        active: true,
      },
    };

    processor.onEnd(sdkSpan(span));

    expect(mock.onEndCalls.length).toBe(1);

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;

    expect(redactedSpan.name).not.toContain("admin@example.com");
    expect(redactedSpan.attributes.email).not.toContain("user@example.com");
    expect(redactedSpan.attributes.count).toBe(42);
    expect(redactedSpan.attributes.active).toBe(true);
  });

  it("does not mutate the original span on onEnd", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "operation admin@example.com",
      attributes: { email: "user@example.com" },
    };

    processor.onEnd(sdkSpan(span));

    expect(span.name).toBe("operation admin@example.com");
    expect(span.attributes.email).toBe("user@example.com");
  });

  it("respects includeAttributes on span attributes", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = {
      redactorConfig: testRedactorConfig,
      includeAttributes: ["email"],
    };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test admin@example.com",
      attributes: {
        email: "user@example.com",
        phone: "+1-555-123-4567",
      },
    };

    processor.onEnd(sdkSpan(span));

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;

    expect(redactedSpan.attributes.email).not.toContain("user@example.com");
    expect(redactedSpan.attributes.phone).toBe("+1-555-123-4567");
  });

  it("respects excludeAttributes on span attributes", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = {
      redactorConfig: testRedactorConfig,
      excludeAttributes: ["phone"],
    };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test",
      attributes: {
        email: "user@example.com",
        phone: "+1-555-123-4567",
      },
    };

    processor.onEnd(sdkSpan(span));

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;

    expect(redactedSpan.attributes.email).not.toContain("user@example.com");
    expect(redactedSpan.attributes.phone).toBe("+1-555-123-4567");
  });

  it("redacts span event names and attributes on onEnd", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test",
      attributes: {},
      events: [
        {
          name: "exception admin@example.com",
          attributes: { email: "user@example.com" },
        },
      ],
    };

    processor.onEnd(sdkSpan(span));

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;
    const events = redactedSpan.events as Array<{
      name: string;
      attributes: Record<string, unknown>;
    }>;

    expect(events[0]?.name).not.toContain("admin@example.com");
    expect(events[0]?.attributes.email).not.toContain("user@example.com");
  });

  it("redacts span status message on onEnd", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test",
      attributes: {},
      status: { message: "error contacting admin@example.com" },
    };

    processor.onEnd(sdkSpan(span));

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;
    const status = redactedSpan.status as { message: string };

    expect(status.message).not.toContain("admin@example.com");
  });

  it("redacts span link attributes on onEnd", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test",
      attributes: {},
      links: [{ attributes: { email: "user@example.com" } }],
    };

    processor.onEnd(sdkSpan(span));

    const call = mock.onEndCalls[0];
    if (!call) {
      throw new Error("expected span to be forwarded");
    }

    const redactedSpan = call.span as MockSpan;
    const links = redactedSpan.links as Array<{
      attributes: Record<string, unknown>;
    }>;

    expect(links[0]?.attributes.email).not.toContain("user@example.com");
  });

  it("does not mutate original span events, status, or links", () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    const span: MockSpan = {
      name: "test",
      attributes: {},
      events: [
        {
          name: "admin@example.com",
          attributes: { email: "user@example.com" },
        },
      ],
      status: { message: "admin@example.com" },
      links: [{ attributes: { email: "user@example.com" } }],
    };

    processor.onEnd(sdkSpan(span));

    const events = span.events as Array<{
      name: string;
      attributes: Record<string, unknown>;
    }>;
    const status = span.status as { message: string };
    const links = span.links as Array<{ attributes: Record<string, unknown> }>;

    expect(events[0]?.name).toBe("admin@example.com");
    expect(events[0]?.attributes.email).toBe("user@example.com");
    expect(status.message).toBe("admin@example.com");
    expect(links[0]?.attributes.email).toBe("user@example.com");
  });

  it("delegates forceFlush", async () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    await processor.forceFlush();

    expect(mock.forceFlushCalls).toBe(1);
  });

  it("delegates shutdown", async () => {
    const mock = new MockSpanProcessor();
    const config: RedactionConfig = { redactorConfig: testRedactorConfig };

    const processor = new SensoredSpanProcessor(mock, config);

    await processor.shutdown();

    expect(mock.shutdownCalls).toBe(1);
  });
});
