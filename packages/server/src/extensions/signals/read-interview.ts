// Sieve reads an interview (guide read-interview.md) and
// makes separate feedback items of it: each thing the person asked for,
// wished for or ran into, with what they said (a short quote), one line of
// what was meant, what kind it is (a bug, a wish, feedback) and the part of
// the product it is about. Feedback is about the product the team builds,
// not about how the factory works. Grouping the items by request is the
// ordinary going through (sort.ts).

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";
import { z } from "zod";

import { Refused } from "../../refused.ts";

const TIME_LIMIT_MS = 10 * 60_000;

const itemSchema = z.object({
  quote: z.string().trim().min(1),
  summary: z.string().trim().min(1).max(200),
  type: z
    .enum(["bug", "wish", "request", "feedback"])
    .catch("feedback")
    .default("feedback"),
  area: z.string().trim().min(1).max(60).nullable().catch(null).default(null),
});
const answerSchema = z.object({ items: z.array(itemSchema) });

export type Item = Omit<z.infer<typeof itemSchema>, "type"> & {
  type: "bug" | "request" | "feedback";
};

export function itemsOf(said: string): Item[] {
  try {
    const parsed = answerSchema.parse(
      JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)),
    );
    // What the team calls a wish, the records call a request.
    return parsed.items.map((one) => ({
      ...one,
      type: one.type === "wish" ? "request" : one.type,
    }));
  } catch {
    throw new Refused(
      "Sieve's reading of the interview could not be understood. Try again.",
    );
  }
}

export async function readInterview(
  options: { claude: Claude; project: string },
  interview: { title: string; text: string },
): Promise<Item[]> {
  const result = await options.claude.run({
    agent: "sorter",
    cwd: options.project,
    prompt: `Reading an interview, as the guide says.\n\nInterview: ${interview.title}\n\n${interview.text}`,
    readOnly: true,
    tools: [],
    deny: ["Read(**/.env*)"],
    instructions: readFileSync(join(guidesFolder, "read-interview.md"), "utf8"),
    session: { id: randomUUID(), resume: false },
    once: true,
    timeLimitMs: TIME_LIMIT_MS,
    onActivity: () => {},
  });
  if (!result.ok)
    throw new Refused(
      `Sieve could not read the interview: ${result.error ?? "no reason given"}.`,
    );
  return itemsOf(result.text);
}
