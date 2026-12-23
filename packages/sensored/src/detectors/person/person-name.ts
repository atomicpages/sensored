import { SensoredError } from "../../errors";
import type { Detection } from "../../types";
import { Detector } from "../base";

interface PersonTerm {
  readonly tags: readonly string[];
  readonly offset: {
    readonly start: number;
    readonly length: number;
  };
}

interface PersonMatch {
  readonly terms: readonly PersonTerm[];
}

type NlpFunction = (text: string) => {
  people: () => {
    out: (format: string) => readonly PersonMatch[];
  };
};

let nlpFn: NlpFunction | undefined;
let loadPromise: Promise<void> | undefined;

export function preloadPersonNameDetector(): Promise<void> {
  if (loadPromise === undefined) {
    loadPromise = import("compromise")
      .then((compromise) => {
        // compromise's types don't expose the callable signature directly
        nlpFn = compromise.default ?? (compromise as unknown as NlpFunction);
      })
      .catch(() => {
        throw new SensoredError("INVALID_CONFIG", "person_name", {
          dependency: "compromise",
          install: "bun add compromise",
          preload: "await preloadPersonNameDetector()",
        });
      });
  }

  return loadPromise;
}

void preloadPersonNameDetector().catch(() => {});

function getNlp(): NlpFunction | null {
  return nlpFn ?? null;
}

export class PersonNameDetector extends Detector {
  readonly id = "person_name";
  readonly entityType = "person_name";
  readonly replacement = "[PERSON_NAME]";

  override readonly stream = Object.freeze({
    maxMatchLength: 40,
    leftContext: 0,
    rightContext: 0,
    boundaryLookaround: 1,
  });

  override detect(text: string): Detection[] {
    const nlp = getNlp();

    if (nlp === null) {
      throw new SensoredError("INVALID_CONFIG", "person_name", {
        dependency: "compromise",
        install: "bun add compromise",
        preload: "await preloadPersonNameDetector()",
      });
    }

    const candidates: Detection[] = [];
    const people = nlp(text).people().out("offset");

    for (const person of people) {
      // Term offsets exclude surrounding punctuation across compromise versions.
      const firstTerm = person.terms[0];
      const lastTerm = person.terms[person.terms.length - 1];
      if (!firstTerm || !lastTerm) {
        continue;
      }

      const start = firstTerm.offset.start;
      let end = lastTerm.offset.start + lastTerm.offset.length;

      if (lastTerm.tags.includes("Abbreviation") && text[end] === ".") {
        end++;
      }

      if (text.slice(start, end).endsWith("'s")) {
        end -= 2;
      }

      if (start >= end) {
        continue;
      }

      if (this.isAdjacentForbidden(text, start, end)) {
        continue;
      }

      candidates.push({
        start,
        end,
        ruleId: "person_name",
        entityType: "person_name",
        reasons: ["person_name.ner"],
      });
    }

    return this.filterGraphemeAligned(candidates, text);
  }
}

export const personNameDetector = new PersonNameDetector();
