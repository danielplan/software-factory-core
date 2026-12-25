// What the Expert is told when it looks: the moment it looks at (or the
// team's question), the board, the plan card, every prototype (its branch
// and the pictures of it running, which it must open), the chat lately,
// its points before with what the team did, and the team's house rules.
// And how its answer is read back: the JSON block it ends with, one point
// or none, with what it would change on the board (when it can).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Board,
  EXPERT_AREAS,
  type Exploration,
  type KobbleStore,
  type Said,
} from "@software-factory/core";
import { expertFolder, guidesFolder } from "@software-factory/skills";

import { agentFiles, instructionsOf } from "../../kobble/agent-files.ts";
import { z } from "zod";

import { inLanguage } from "../../language.ts";
import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { planReading } from "./card.ts";
import { houseRulesOf } from "./expert-files.ts";
import { productPicture } from "./product-picture.ts";
import {
  allRules,
  namesALetter,
  type NamedRule,
  RULEBOOKS,
  ruleOf,
} from "./expert-rules.ts";

// When it looks: a new prototype made, a change that is a new screen,
// layout or step (Doodle's bigger changes), a tech choice drawn; or asked,
// any time, by the team (@Expert) or by Doodle on the team's word.
export type Moment =
  | { kind: "made" | "bigger"; prototype: string }
  | { kind: "choice"; choice: string }
  | { kind: "asked"; asked: string };

// The chat lately: the last messages it reads.
const LATELY = 14;

export function expertPrompt(
  on: { store: () => KobbleStore; root: string; project: string },
  id: string,
  moment: Moment,
): string {
  const store = on.store();
  const exploration = explorationOf(store, id);
  const board = store.board(id);
  const said = store.conversation(id).messages;
  const rules = houseRulesOf(store)
    .rules.filter((rule) => rule.state === "confirmed")
    .map((rule) => `- ${rule.text}`);
  return [
    `Exploration ${id}, "${exploration.title}". ${momentWords(moment)}`,
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    "",
    "## The board",
    boardText(exploration, board),
    "",
    "## The plan card",
    planReading(store, id),
    "",
    ...prototypeLines(on.root, exploration, board),
    "## The chat lately",
    ...said.slice(-LATELY).map(chatLine),
    "",
    "## Your points before, and what the team did (never raise them again)",
    ...beforeLines(said),
    "",
    "## The team's house rules (they decided these; they win over your rulebook)",
    ...(rules.length > 0 ? rules : ["(none yet)"]),
    "",
    "## The products",
    productPicture(on.root, on.project),
  ].join("\n");
}

function momentWords(moment: Moment): string {
  switch (moment.kind) {
    case "made":
      return `Doodle just built prototype ${moment.prototype}, a new prototype. Look at it first.`;
    case "bigger":
      return `Doodle just changed prototype ${moment.prototype} with a new screen, layout or step. Look at what changed first.`;
    case "choice":
      return `Doodle just drew ${moment.choice} on the board, a choice whose options differ in how it works behind the screens (data, sign-in, payments or outside services). Look at it first.`;
    case "asked":
      return `The team asks you, in the chat: "${moment.asked}". Answer that, as one point, even when it is below your bar.`;
  }
}

const WHO: Record<Said["from"], string> = {
  you: "Team",
  kobold: "Doodle",
  // Doodle's own build messages (stored as "tinker").
  tinker: "Doodle (building)",
  expert: "You",
};

export function chatLine(said: Said): string {
  const job = said.job ? ` [${said.job.act} ${said.job.prototype}]` : "";
  return `- ${WHO[said.from]}${job}: ${said.text.slice(0, 400)}`;
}

function beforeLines(said: Said[]): string[] {
  const points = said.flatMap(({ text, point }) => {
    if (!point) return [];
    const why = point.reason ? `: ${point.reason}` : "";
    return [`- (${point.area}) ${text} → ${point.todo} [${point.state}${why}]`];
  });
  return points.length > 0 ? points : ["(nothing yet)"];
}

// Every prototype on the board: its branch, and its pictures to open.
function prototypeLines(
  root: string,
  exploration: Exploration,
  board: Board,
): string[] {
  const made = board.things.flatMap((one) =>
    one.kind === "prototype" ? [one] : [],
  );
  if (made.length === 0) return ["## No prototype", "(none on the board)", ""];
  return made.flatMap((one) => {
    const pictures = picturesOf(root, exploration.id, one.key);
    return [
      `## Prototype ${one.key}: ${one.name}`,
      `Its code is on branch \`${one.branch}\`: read it with \`git show ${one.branch}:<path>\`, and what it changed with \`git diff HEAD...${one.branch} --stat\` (leave out node_modules).`,
      pictures.length > 0
        ? `Pictures of it running, one per variant (open each with Read before you judge how it looks): ${pictures.join(", ")}`
        : "No picture of it running yet: judge from its code and say so.",
      "",
    ];
  });
}

function picturesOf(root: string, exploration: string, key: string): string[] {
  const folder = join(root, "kobble", "explorations", exploration, "looks");
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name === `${key}.png` || name.startsWith(`${key}-`))
    .map((name) => join(folder, name));
}

// What it works from: its files (the expert/ folder of the skills, and a
// project's own in factory/expert/, which wins), then its guides on how it
// answers and its rulebooks for product, screens and tech (rules from
// published sources, named by id), in the team's language.
export function expertGuide(root: string): string {
  const files = instructionsOf(agentFiles(expertFolder, join(root, "expert")));
  const guides = ["expert.md", "expert-answer.md", ...Object.values(RULEBOOKS)]
    .map((name) => readFileSync(join(guidesFolder, name), "utf8"))
    .join("\n\n");
  return inLanguage(`${files}\n\n${guides}`);
}

// It reads the product, the prototypes' branches (git show, git diff) and
// the web for what the product cannot tell it; it changes nothing.
export const LOOK_RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "Bash", "WebSearch", "WebFetch"],
  deny: [
    "Read(**/.env*)",
    "Bash(git push:*)",
    "Bash(git commit:*)",
    "Bash(git checkout:*)",
    "Bash(git switch:*)",
    "Bash(git reset:*)",
    "Bash(git merge:*)",
    "Bash(rm:*)",
    "Bash(mv:*)",
    "Bash(npm:*)",
    "Bash(npx:*)",
  ],
};

const area = z.enum(EXPERT_AREAS).catch("product");
const words = z.string().trim().min(1);

// How long a point's parts may be, so the card reads at a glance: what
// goes wrong in one sentence, the example in two to four short steps, the
// suggestion, and why.
export const POINT_LIMITS = {
  what: 110,
  step: 90,
  todo: 120,
  change: 140,
  why: 160,
} as const;
export const STEPS = { min: 2, max: 4 } as const;

// The JSON block it ends with: its one point, or none; `limit` refuses a
// point longer than POINT_LIMITS.
function answerSchemaOf(limit: boolean) {
  const most = (key: keyof typeof POINT_LIMITS) =>
    limit ? words.max(POINT_LIMITS[key]) : words;
  return z.object({
    point: z
      .object({
        area,
        what: most("what"),
        todo: most("todo"),
        change: most("change").nullish(),
        preview: z.object({ title: words.max(60), diagram: words }).nullish(),
        why: most("why"),
        rule: z
          .union([
            z.string(),
            z.object({
              name: z.string().nullish(),
              says: z.string().nullish(),
              link: z.string().nullish(),
            }),
          ])
          .nullish(),
        steps: z.array(z.string()).nullish(),
        on: z.string().nullish(),
        source: z.string().nullish(),
      })
      .nullable(),
    options: z
      .array(
        z.object({
          choice: z.string(),
          option: z.string(),
          note: z.string().trim().min(1).max(220),
        }),
      )
      .max(6)
      .optional()
      .default([]),
  });
}
const answerSchema = answerSchemaOf(true);
export type ExpertAnswer = z.infer<typeof answerSchema>;

// Its answer read; null when there is no JSON block that fits.
export function readAnswer(text: string): ExpertAnswer | null {
  const parsed = answerSchema.safeParse(lastJson(text));
  return parsed.success ? parsed.data : null;
}

// What to tell it when its point fits but breaks how a point is said: a
// part too long, no rule from the rulebooks (or one that is not there), a
// prototype named by its letter; null when it is fine.
export function pointProblem(text: string): string | null {
  const parsed = answerSchemaOf(false).safeParse(lastJson(text));
  const point = parsed.success ? parsed.data.point : null;
  if (!point) return null;
  const problems = [...tooLongParts(point), ...unfounded(point)];
  return problems.length > 0
    ? `Say the same point again, ending with the same JSON block, fixed: ${problems.join("; ")}.`
    : null;
}

type PointWords = {
  what: string;
  todo: string;
  change?: string | null;
  why: string;
  steps?: string[] | null;
  rule?: NamedRule | null;
};

const LONGEST: (keyof Omit<typeof POINT_LIMITS, "step">)[] = [
  "what",
  "todo",
  "change",
  "why",
];

function tooLongParts(point: PointWords): string[] {
  const long = LONGEST.filter(
    (key) => (point[key]?.length ?? 0) > POINT_LIMITS[key],
  ).map((key) => `\`${key}\` at most ${String(POINT_LIMITS[key])} letters`);
  const steps = point.steps ?? [];
  if (steps.some((step) => step.length > POINT_LIMITS.step))
    long.push(`each step at most ${String(POINT_LIMITS.step)} letters`);
  return long;
}

function unfounded(point: PointWords): string[] {
  const problems: string[] = [];
  if (!ruleOf(allRules(), point.rule))
    problems.push(
      "`rule` must name the established principle it rests on: an example rule's id, or an object with its `name`, its `says` in plain words and a `link` (look it up online) where the team can read it up; without one, post no point",
    );
  const steps = (point.steps ?? []).filter((step) => step.trim());
  if (steps.length < STEPS.min || steps.length > STEPS.max)
    problems.push(
      `\`steps\` must tell what happens as a concrete example, ${String(STEPS.min)} to ${String(STEPS.max)} short steps from the person's side`,
    );
  const words = [
    point.what,
    point.todo,
    point.change ?? "",
    point.why,
    ...steps,
  ];
  if (words.some(namesALetter))
    problems.push(
      'never name a prototype by its letter ("A", "prototype B"): say "the prototype", or what it shows',
    );
  return problems;
}

// The JSON an agent ended its answer with: the last fenced block, or from
// the first "{" to the last "}"; null when it is not JSON.
export function lastJson(text: string): unknown {
  const end = text.lastIndexOf("```");
  const start = end > 0 ? text.lastIndexOf("```", end - 1) : -1;
  const fenced =
    start >= 0 ? text.slice(text.indexOf("\n", start) + 1, end) : "";
  const block = fenced.includes("{")
    ? fenced
    : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return JSON.parse(block);
  } catch {
    return null;
  }
}
