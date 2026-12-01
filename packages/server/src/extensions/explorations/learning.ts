// What the reviewers learn about the team: once every note of a look is
// fixed or kept, a short conversation (guide reviewers-learn.md) reads what
// the team did with them and the lines learned so far, and writes the lines
// anew: how this team thinks and what it cares about, so the next look
// ranks its notes by it and stops raising what the team turned down for a
// reason. The team can change or take away any line.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Claude,
  type KobbleStore,
  type LearnedLine,
  REVIEWERS,
  type Review,
  type ReviewNote,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import { learnedOf, saveLearned } from "./review-files.ts";
import { lastJson } from "./review-prompt.ts";

const TIME_LIMIT_MS = 2 * 60_000;
const MOST_LINES = 12;

const linesSchema = z.object({
  lines: z
    .array(
      z.object({
        by: z.enum([...REVIEWERS, "all"]),
        text: z.string().trim().min(1).max(200),
        from: z.string().optional().default(""),
      }),
    )
    .max(MOST_LINES),
});

export async function learnFrom(
  on: { claude: Claude; project: string; store: () => KobbleStore },
  review: Review,
): Promise<void> {
  const store = on.store();
  const now = learnedOf(store).lines;
  const prompt = [
    "## What the team did with this look's notes",
    `Reviewer: ${review.by}`,
    ...(review.asked ? [`They asked: "${review.asked}"`] : []),
    ...(review.answer
      ? [`They answered its question: "${review.answer}"`]
      : []),
    ...review.notes.map(
      (note) => `- ${note.what} → ${note.suggestion}: ${didWords(note)}`,
    ),
    "",
    "## The lines learned so far",
    ...(now.length > 0
      ? now.map((line) => `- [${line.by}] ${line.text} (from: ${line.from})`)
      : ["(none)"]),
  ].join("\n");
  const result = await on.claude
    .run({
      cwd: on.project,
      prompt,
      readOnly: true,
      tools: [],
      instructions: readFileSync(
        join(guidesFolder, "reviewers-learn.md"),
        "utf8",
      ),
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    })
    .catch(() => null);
  if (!result?.ok) return;
  const parsed = linesSchema.safeParse(lastJson(result.text));
  if (!parsed.success) return;
  const added = new Date().toISOString();
  const kept = new Map(now.map((line) => [line.text, line]));
  saveLearned(store, {
    lines: parsed.data.lines.map((line, at) => {
      const same = kept.get(line.text);
      return (
        same ?? {
          id: `L-${String(Date.now())}${String(at)}`,
          by: line.by,
          text: line.text,
          from: line.from || `${review.by} look ${review.id}`,
          added,
        }
      );
    }),
  });
}

// What the team did with a note, in their words.
function didWords(note: ReviewNote): string {
  if (note.state === "fix") return "they asked to fix it";
  return note.reason
    ? `they kept it as it is (why: ${note.reason})`
    : "they kept it as it is";
}

// The team changes a line in its own words, or takes it away.
export function changeLearned(
  store: KobbleStore,
  act: { line: string; text?: string },
): LearnedLine[] {
  const lines = learnedOf(store).lines;
  if (!lines.some((one) => one.id === act.line))
    throw new Refused(`There is no line “${act.line}”.`);
  const text = act.text?.trim();
  return saveLearned(store, {
    lines: text
      ? lines.map((one) => (one.id === act.line ? { ...one, text } : one))
      : lines.filter((one) => one.id !== act.line),
  }).lines;
}
