// The plan of an exploration: one Markdown text (plan.md) in three parts, the
// last ending with the same once more, exact, for Bolt. Doodle changes a
// passage of it, a person writes in it, and every version before is kept
// (card.json). What Kobble holds to: what a person wrote is not changed
// without their say, and nothing is in it word for word as somebody said it
// in a signal or an interview.

import type {
  KobbleStore,
  PlanCard,
  PlanVersion,
} from "@software-factory/core";

import { savePlanBy } from "../../kobble/logged-store.ts";
import { Refused } from "../../refused.ts";

export const PLAN_PARTS = {
  does: "What it does",
  see: "What people see",
  behind: "What happens behind the scenes",
} as const;

export type PlanPart = keyof typeof PLAN_PARTS;
export const PLAN_PART_KEYS = ["does", "see", "behind"] as const;

export const NO_PLAN_CARD: PlanCard = {
  product: [],
  uiux: [],
  tech: [],
  testing: [],
};

// What a plan of before agreed, as the first version of the text; what was
// only Doodle's idea is left out and brought up in the talk.
export function textOfLines(card: PlanCard | null): string {
  if (!card) return "";
  const settled = (lines: PlanCard["product"]) =>
    lines
      .filter((line) => line.agreed || line.handedOver)
      .map((line) => `- ${line.text}`);
  const drawn = (area: string) =>
    (card.pictures ?? [])
      .filter((one) => one.area === area)
      .map(
        (one) => `**${one.title}**\n\n\`\`\`mermaid\n${one.diagram}\n\`\`\``,
      );
  const parts: [string, string[]][] = [
    [PLAN_PARTS.does, [settled(card.product).join("\n"), ...drawn("product")]],
    [PLAN_PARTS.see, [settled(card.uiux).join("\n"), ...drawn("uiux")]],
    [
      PLAN_PARTS.behind,
      [
        [...settled(card.tech), ...settled(card.testing)].join("\n"),
        ...drawn("tech"),
      ],
    ],
  ];
  return parts
    .map(([title, blocks]) => [title, blocks.filter(Boolean)] as const)
    .filter(([, blocks]) => blocks.length > 0)
    .map(([title, blocks]) => `## ${title}\n\n${blocks.join("\n\n")}`)
    .join("\n\n");
}

// The lines of before that nobody answered.
export function unanswered(card: PlanCard | null): string[] {
  if (!card) return [];
  return [...card.product, ...card.uiux, ...card.tech, ...card.testing]
    .filter((line) => !line.agreed && !line.handedOver)
    .map((line) => line.text);
}

export const planNow = (store: KobbleStore, id: string): string =>
  store.plan(id) ?? textOfLines(store.card(id));

const headingAt = (lines: string[], title: string) =>
  lines.findIndex((line) => line.trim() === `## ${title}`);

// The text with the passage at the end of a part (before the folded one for
// Bolt, which stays last), the part made in its place among the three when it
// is not there yet.
function added(text: string, part: PlanPart, passage: string): string {
  const lines = text.split("\n");
  const at = headingAt(lines, PLAN_PARTS[part]);
  if (at >= 0) {
    const next = lines.findIndex((line, i) => i > at && line.startsWith("## "));
    let end = next < 0 ? lines.length : next;
    const folded = lines.findIndex(
      (line, i) => i > at && i < end && line.startsWith("<details"),
    );
    if (folded >= 0 && !passage.startsWith("<details")) end = folded;
    const before = lines.slice(0, end).join("\n").trimEnd();
    const after = lines.slice(end).join("\n");
    return [before, passage, after].filter(Boolean).join("\n\n");
  }
  const later = PLAN_PART_KEYS.slice(PLAN_PART_KEYS.indexOf(part) + 1)
    .map((key) => headingAt(lines, PLAN_PARTS[key]))
    .find((found) => found >= 0);
  const block = `## ${PLAN_PARTS[part]}\n\n${passage}`;
  const head = lines
    .slice(0, later ?? lines.length)
    .join("\n")
    .trimEnd();
  const tail = later === undefined ? "" : lines.slice(later).join("\n");
  return [head, block, tail].filter(Boolean).join("\n\n");
}

export type Change = { part?: PlanPart; find?: string; text: string };

export function changed(plan: string, change: Change): string {
  const passage = change.text.trim();
  if (change.find) {
    const [before, after, more] = plan.split(change.find);
    if (after === undefined || more !== undefined)
      throw new Refused(
        "`find` is a passage that stands in the plan exactly once: look at the plan and copy it.",
      );
    return `${before ?? ""}${passage}${after}`.replaceAll(/\n{3,}/g, "\n\n");
  }
  if (!change.part)
    throw new Refused("Say which part the words go in, or what they replace.");
  if (!passage) throw new Refused("There is nothing to write.");
  return added(plan, change.part, passage);
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("## "));

// The lines a person wrote that stand in the plan now.
export function personsLines(history: PlanVersion[], plan: string): string[] {
  const theirs = history.flatMap((version, at) => {
    if (version.by !== "person") return [];
    const before = new Set(linesOf(history[at - 1]?.text ?? ""));
    return linesOf(version.text).filter((line) => !before.has(line));
  });
  const now = new Set(linesOf(plan));
  return [...new Set(theirs)].filter((line) => now.has(line));
}

// The longest run of words a quote may have in common with what was said.
const QUOTE_WORDS = 8;

const wordsOfText = (text: string) =>
  text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

// Words taken over from what somebody said, when the plan has them in a row.
export function quoted(plan: string, said: string[]): string | null {
  const words = wordsOfText(plan);
  const heard = said.map((one) => ` ${wordsOfText(one).join(" ")} `);
  for (let at = 0; at + QUOTE_WORDS <= words.length; at += 1) {
    const run = words.slice(at, at + QUOTE_WORDS).join(" ");
    if (heard.some((one) => one.includes(` ${run} `))) return run;
  }
  return null;
}

// The new text saved, the version before kept.
export function savePlan(
  store: KobbleStore,
  id: string,
  text: string,
  by: PlanVersion["by"],
): void {
  const card = store.card(id) ?? NO_PLAN_CARD;
  const history = [...(card.history ?? [])];
  const before = planNow(store, id);
  const at = new Date().toISOString();
  if (history.length === 0 && before)
    history.push({ text: before, at, by: "kobold" });
  history.push({ text, at, by });
  store.saveCard(id, { ...card, history });
  savePlanBy(store, id, text, by);
}
