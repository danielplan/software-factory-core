// The kobold's look back: it reads the digests of the runs (traces.ts) and
// names what went oddly, each finding with where it belongs. The factory:
// Kobble's own machinery, such as the build line, its checks and time
// limits, the git hooks, the guides and skills an agent is given, files or
// tools the factory should have provided. The app: the product's own code,
// such as its tests, its start, its build and its packages. Not sure: it
// says so. Asked with no tools: it judges only what
// it is shown. A factory finding's words are written for Kobble's public
// board, in general terms; only its evidence quotes the trace, and that
// stays on this computer (public-text.ts checks before sending).

import { randomUUID } from "node:crypto";

import type { Claude } from "@software-factory/core";
import { z } from "zod";

import { inLanguage } from "../../../language.ts";

export const PLACES = ["factory", "app", "unsure"] as const;
export type Place = (typeof PLACES)[number];

export type Seen = {
  // The same problem has the same key every time it is seen.
  key: string;
  card: number | null;
  title: string;
  what: string;
  evidence: string;
  where: Place;
  why: string;
};

const seenSchema = z.object({
  key: z
    .string()
    .trim()
    .toLowerCase()
    .transform((key) => key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
    .pipe(z.string().min(1)),
  card: z.number().int().nullable().catch(null),
  title: z.string().trim().min(1),
  what: z.string().trim().min(1),
  evidence: z.string().trim().catch(""),
  where: z.enum(PLACES).catch("unsure"),
  why: z.string().trim().catch(""),
});

const answerSchema = z.object({ findings: z.array(z.unknown()) });

const TIME_LIMIT_MS = 10 * 60_000;

export const RULE = [
  "You look back at how a software factory's coding agents built cards, from digests of their runs: each run's steps, its Claude Code sessions (calls that took long, errors, what was done again and again, last words) and when the computer slept.",
  "Name only what went oddly and is worth fixing so it does not happen again: " +
    "a command or test that hung or took far too long, an agent waiting or polling, the same thing tried again and again, a guide, skill or file the agent looked for that was not there, a tool that was refused, work done twice, a check that failed and then passed with nothing changed. " +
    "Ordinary work, a test that failed once and was fixed, and the agent's own mistakes that it corrected are not findings.",
  "Say where each one belongs. " +
    '"factory": ' +
    "Kobble, the factory itself: " +
    "its build line, the checks it runs and their time limits, the git hooks, the guides, skills and instructions it gives the agents, files or tools it should have provided, how it starts sessions. " +
    '"app": ' +
    "the product being built: " +
    "its own tests, start command, build, packages and code. " +
    '"unsure" when the digest does not tell.',
  "When a long wait lines up with the computer sleeping, the sleep explains it: it is not the app's problem. Say so, and name it a factory finding only when the factory should have handled it (a time limit counted across the sleep, a run left waiting after it).",
  'The key names the problem itself, the same every time it happens, in a few lowercase words with dashes ("verify-hangs-after-sleep", "missing-skill-resolve-conflicts"). ' +
    "The title is one short plain sentence. " +
    "what says what happened and what it cost, in two or three plain sentences. " +
    "evidence is the few lines from the digest that show it, copied. " +
    "why says in one sentence why it belongs where you put it.",
  "A factory finding goes to Kobble's feedback board, which is public, so its title, what and why say only what went wrong in Kobble, in general terms: " +
    "which step of the build line, check, git hook, skill or guide, time limit, or missing file or tool, and what it cost. " +
    "Never name the company, its products, people or data there, never give a path, web address or email, never quote the product's code or the trace: " +
    'say "a test of the product", "the product\'s start command". ' +
    "Only evidence copies lines from the digest; it stays on the team's computer and is never sent.",
  "Fewer, clearer findings are better. None is a fine answer.",
  'Answer with JSON only: {"findings": [{"key": "…", "card": 12 or null, "title": "…", "what": "…", "evidence": "…", "where": "factory" | "app" | "unsure", "why": "…"}]}.',
].join("\n");

// The findings in the digests; null when the kobold could not answer.
export async function lookBack(
  claude: Claude,
  cwd: string,
  digests: string[],
): Promise<Seen[] | null> {
  const result = await claude
    .run({
      agent: "sorter",
      cwd,
      prompt: `The runs to look back at:\n\n${digests.join("\n\n")}`,
      readOnly: true,
      tools: [],
      instructions: inLanguage(RULE),
      session: { id: randomUUID(), resume: false },
      once: true,
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    })
    .catch(() => null);
  if (!result?.ok) return null;
  return readFindings(result.text);
}

// The findings in the kobold's answer; null when it is not one. A finding
// that does not read is left out.
export function readFindings(text: string): Seen[] | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const answer = answerSchema.parse(JSON.parse(text.slice(start, end + 1)));
    return answer.findings.flatMap((one) => {
      const read = seenSchema.safeParse(one);
      return read.success ? [read.data] : [];
    });
  } catch {
    return null;
  }
}
