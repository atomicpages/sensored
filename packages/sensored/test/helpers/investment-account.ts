import { strict as assert } from "node:assert";
import { createRedactor } from "../../src";

async function* chunks(input: string) {
  yield input;
}

function assertDuration(start: number, operation: string) {
  const elapsed = performance.now() - start;
  assert.ok(
    elapsed < 500,
    `${operation} took ${elapsed.toFixed(1)} ms (limit 500 ms)`,
  );
}

for (const preset of ["pci-dss", "finance", "soc2"] as const) {
  const redactor = createRedactor({ presets: [preset], rules: {} });
  const dashes = "SIPP" + "-".repeat(4000);
  const spaces = "IRA" + " ".repeat(4000);

  for (const [input, expected] of [
    [dashes, dashes],
    [spaces, spaces],
    ["Fund IRA--A/C - NUMBER.# AB123456", "Fund [INVESTMENT_ACCOUNT]"],
  ] as const) {
    const start = performance.now();
    assert.equal(redactor.redact(input), expected);
    assertDuration(start, `${preset} redact`);

    const streamStart = performance.now();
    let output = "";

    for await (const event of redactor.stream(chunks(input))) {
      if (event.type === "text") {
        output += event.text;
      } else if (event.type === "detection") {
        output += event.group.replacement;
      }
    }

    assert.equal(output, expected);
    assertDuration(streamStart, `${preset} stream`);
  }
}
