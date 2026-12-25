// What Sieve is told to try a bug out (guide try-out.md, with the try-out
// skill): the signal as the team sees it and every quote with where and when
// it happened, the copy's products and where its pictures go.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { KobbleSignal, PersonaTest } from "@software-factory/core";
import { guidesFolder, skillsFolder } from "@software-factory/skills";

import type { TryCopy } from "../../plugs/work.ts";
import { cardSource, cardWords, momentOf } from "./card-words.ts";
import type { SortGroup } from "./sorter-helpers.ts";

// The guide, then the skill it follows, without its frontmatter.
export function tryOutInstructions(): string {
  const guide = readFileSync(join(guidesFolder, "try-out.md"), "utf8");
  const skill = readFileSync(join(skillsFolder, "try-out", "SKILL.md"), "utf8")
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
    .trim();
  return `${guide.trim()}\n\n---\n\n# The try-out skill\n\n${skill}`;
}

// A quote: whose words, from where, when, and where in a test it happened.
function quote(signal: KobbleSignal, test: PersonaTest | null): string {
  const who = [cardSource(signal), signal.persona, signal.at.slice(0, 16)]
    .filter(Boolean)
    .join(", ");
  return [`- (${who}) ${cardWords(signal)}`, momentOf(signal, test)]
    .filter(Boolean)
    .join("\n");
}

export function tryOutPrompt(
  group: Pick<SortGroup, "title" | "about" | "detail">,
  heard: { signal: KobbleSignal; test: PersonaTest | null }[],
  copy: TryCopy,
): string {
  const shot = join(copy.shots, "<what>.png");
  return [
    `Try this bug out: ${group.title}`,
    group.detail || group.about,
    `## What people said\n\n${heard.map((one) => quote(one.signal, one.test)).join("\n\n")}`,
    copy.about,
    [
      "## Your pictures",
      "",
      `Take each picture with your browser's tools: \`browser_navigate\`, then \`browser_take_screenshot\` with \`filename\` set to its full path (\`${shot}\`).`,
      "In your answer, name each picture by its file name only (`before.png`).",
      "Never use a script or a test to take one, and never write a file anywhere else.",
    ].join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

// Said when the limit is reached: what it has is written down at once.
export const TIME_IS_UP =
  "Time is up. Write what you have found so far as the JSON the guide asks for, from what you did and saw: no more trying. When you saw nothing yet, say what you tried.";
