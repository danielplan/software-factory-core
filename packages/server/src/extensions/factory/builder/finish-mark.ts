// What the builder's typed finish says, kept in its comment on the card as a
// hidden block (<!-- software-factory:finish {json} -->), so the Factory page
// reads the kind of stop and its fields from the finish itself, never from
// the words around it.

export const FINISH_RESULTS = [
  "done",
  "continue",
  "needs_you",
  "factory_problem",
  "gave_up",
] as const;
export type { Finish } from "../../../asking-view.ts";
import type { Finish } from "../../../asking-view.ts";

const START = "<!-- software-factory:finish";
const END = "-->";

// JSON that cannot close the comment it sits in.
const safe = (json: string) =>
  json.replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");

export function finishBlock(finish: Finish): string {
  return `${START} ${safe(JSON.stringify(finish))} ${END}`;
}

function where(
  body: string,
): { from: number; to: number; json: string } | null {
  const from = body.indexOf(START);
  if (from === -1) return null;
  const end = body.indexOf(END, from + START.length);
  if (end === -1) return null;
  return {
    from,
    to: end + END.length,
    json: body.slice(from + START.length, end),
  };
}

export function withoutFinish(text: string): string {
  const block = where(text);
  return block ? text.slice(0, block.from) + text.slice(block.to) : text;
}

const text = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

function kobbleOf(value: unknown) {
  if (typeof value !== "object" || value === null) return {};
  const { title, what, expected } = value as Record<string, unknown>;
  if (!text(title) || !text(what)) return {};
  return {
    kobble: {
      title: text(title),
      what: text(what),
      expected: text(expected),
    },
  };
}

// The finish a comment carries; none without one, or one that is not whole.
export function readFinish(body: string): Finish | null {
  const json = where(body)?.json;
  if (!json) return null;
  try {
    const read = JSON.parse(json) as Record<string, unknown>;
    switch (read.result) {
      case "done":
        return {
          result: "done",
          description: text(read.description),
          ...(read.already === true ? { already: true } : {}),
        };
      case "continue":
        return {
          result: "continue",
          done: text(read.done),
          next: text(read.next),
        };
      case "needs_you": {
        const answers = Array.isArray(read.answers) ? read.answers : [];
        return {
          result: "needs_you",
          question: text(read.question),
          why: text(read.why),
          answers: answers.map((one: Record<string, unknown>, at: number) => ({
            key: text(one.key) || String.fromCharCode(65 + at),
            answer: text(one.answer),
            means: text(one.means),
          })),
          suggested: text(read.suggested),
          finished: text(read.finished),
        };
      }
      case "factory_problem":
        return {
          result: "factory_problem",
          failed: text(read.failed),
          tried: text(read.tried),
          instead: text(read.instead),
          ...kobbleOf(read.kobble),
          ...(text(read.sent) ? { sent: text(read.sent) } : {}),
        };
      case "gave_up":
        return {
          result: "gave_up",
          done: text(read.done),
          missing: text(read.missing),
          why: text(read.why),
        };
      default:
        return null;
    }
  } catch {
    return null;
  }
}
