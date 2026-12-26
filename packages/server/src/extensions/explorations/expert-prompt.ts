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
  runsApp,
  runningName,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { guideFiles, instructionsOf } from "../../skill-folder.ts";
import { z } from "zod";

import { inLanguage } from "../../language.ts";
import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { planReading } from "./card.ts";
import { houseRulesOf } from "./expert-files.ts";
import { hasMemory } from "../../memory/files.ts";
import { productPicture } from "./product-picture.ts";
import { namesALetter, type NamedRule, ruleOf } from "./expert-rules.ts";

// What it is asked: by the team (@Expert), or by Doodle, on the team's word
// or at a moment its own SKILL.md names.
export type Moment = { kind: "asked"; asked: string };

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
    // With a shared memory they are among its rules, given in full.
    ...(hasMemory(on.project)
      ? []
      : [
          "## The team's house rules (they decided these; they win over your own judgement)",
          ...(rules.length > 0 ? rules : ["(none yet)"]),
          "",
        ]),
    "## The products",
    productPicture(on.root, on.project),
  ].join("\n");
}

function momentWords({ asked }: Moment): string {
  return `You are asked, in the chat: "${asked}". Answer that, as one point, even when nothing would really hurt.`;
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
  const made = board.things.flatMap((one) => (runsApp(one) ? [one] : []));
  if (made.length === 0) return ["## No prototype", "(none on the board)", ""];
  return made.flatMap((one) => {
    const pictures = picturesOf(root, exploration.id, one.key);
    return [
      `## Prototype ${one.key}: ${runningName(one)}`,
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
// project's own in factory/expert/, which wins), then its guides on the talk
// and on how it answers, in the team's language.
export function expertGuide(root: string): string {
  const files = instructionsOf(guideFiles(root, "expert"));
  const guides = ["expert.md", "expert-answer.md"]
    .map((name) => readFileSync(join(guidesFolder, name), "utf8"))
    .join("\n\n");
  return inLanguage(`${files}\n\n${guides}`);
}

// When the Expert is asked without anybody asking: its own words, the
// description at the head of its SKILL.md (a project's own wins).
export function expertWhen(factory: string): string {
  const skill = guideFiles(factory, "expert").find(
    (one) => one.name === "SKILL.md",
  );
  return /^description:(.*)$/m.exec(skill?.text ?? "")?.[1]?.trim() ?? "";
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

// The JSON block it ends with: its one point, or none. How long a part is
// is the card's to show, not a limit here.
const answerSchema = z.object({
  point: z
    .object({
      area,
      what: words,
      todo: words,
      change: words.nullish(),
      preview: z.object({ title: words, diagram: words }).nullish(),
      why: words,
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
        note: z.string().trim().min(1),
      }),
    )
    .optional()
    .default([]),
});
export type ExpertAnswer = z.infer<typeof answerSchema>;

// Its answer read; null when there is no JSON block that fits.
export function readAnswer(text: string): ExpertAnswer | null {
  const parsed = answerSchema.safeParse(lastJson(text));
  return parsed.success ? parsed.data : null;
}

// What to tell it when its point fits but breaks how a point is said: no
// principle with a page to read it up, or a prototype named by its letter;
// null when it is fine.
export function pointProblem(text: string): string | null {
  const point = readAnswer(text)?.point;
  if (!point) return null;
  const problems = unfounded(point);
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

function unfounded(point: PointWords): string[] {
  const problems: string[] = [];
  if (!ruleOf(point.rule))
    problems.push(
      "`rule` must name the established principle it rests on, with its `name`, what it `says` in plain words and a `link` (look it up online) where the team can read it up; without one, post no point",
    );
  const words = [
    point.what,
    point.todo,
    point.change ?? "",
    point.why,
    ...(point.steps ?? []),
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
