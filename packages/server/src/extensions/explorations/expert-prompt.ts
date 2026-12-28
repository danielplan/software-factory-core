// What the Expert is told when it looks: why (the whole plan once, what is
// new since its last look, or what it was asked), the board, the plan card,
// every prototype (its branch and the pictures of it running, which it must
// open), the chat lately, what it found before, and the team's house rules.
// And the files it works from.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Board,
  type Exploration,
  type ExpertFinding,
  type KobbleStore,
  type Said,
  runsApp,
  runningName,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { inLanguage } from "../../language.ts";
import {
  guideFiles,
  type GuideFile,
  instructionsOf,
  writeGuide,
} from "../../skill-folder.ts";
import { hasMemory } from "../../memory/files.ts";
import { explorationOf } from "./actions.ts";
import { boardText } from "./board-things.ts";
import { planReading } from "./card.ts";
import { houseRulesOf } from "./expert-files.ts";
import { expertStateOf } from "./expert-state.ts";
import { productPicture } from "./product-picture.ts";

// Why it looks: the whole plan once before what they'll get; along, at what
// is new since its last look; or asked, by a person (a button or "@Expert")
// or by Doodle.
export type Moment =
  | { kind: "read" }
  | { kind: "along"; about: string[] }
  | { kind: "asked"; asked: string; by: "person" | "kobold" };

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
    "## What you found before, and what became of it (never raise one again)",
    ...beforeLines(expertStateOf(store, id).findings),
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
    "",
    ...(moment.kind === "read" ? [wholePlanPage(on.root)] : []),
  ].join("\n");
}

const READ_WORDS =
  "The plan is about to be shown to the team as what they'll get. Read all of it once, as your the-whole-plan.md below says. At most four findings, the ones that matter most first; most reads end with none.";

function momentWords(moment: Moment): string {
  if (moment.kind === "read") return READ_WORDS;
  if (moment.kind === "along")
    return `You read along. New since your last look: ${moment.about.join("; ")}. Look only at that and what it touches. At most one finding; most looks end without a word.`;
  return `You are asked${moment.by === "person" ? " by the team" : " by Doodle, for the team"}: "${moment.asked}". Answer that: one finding when there is something to decide, else what you think in \`say\`, even when nothing would really hurt.`;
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

const BECAME: Record<ExpertFinding["state"], string> = {
  found: "not told yet",
  asked: "asked, waiting",
  settled: "settled",
  left: "left to the builder",
  said: "told",
  dropped: "dropped",
};

function beforeLines(findings: ExpertFinding[]): string[] {
  const lines = findings.map((one) => {
    const how = one.how ? `: ${one.how}` : "";
    return `- (${one.kind}) ${one.title}: ${one.what} [${BECAME[one.state]}${how}]`;
  });
  return lines.length > 0 ? lines : ["(nothing yet)"];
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

// What it works from: how it looks and speaks (its expert/ folder, and a
// project's own in factory/expert/, which wins), then its guide on the talk
// and on how it answers, in the team's language. Its pages on screens, the
// technical part and Why? are written where it can open them, so no look's
// prompt grows with what it does not need.
const ALWAYS = new Set(["SKILL.md", "docs/our-way.md"]);
const WHOLE_PLAN = "docs/the-whole-plan.md";

export function expertGuide(root: string): string {
  const files = guideFiles(root, "expert");
  const own = files.filter((one) => one.own && !ALWAYS.has(one.name));
  const given = files.filter(
    (one) => ALWAYS.has(one.name) || (own.includes(one) && isPage(one)),
  );
  const later = files.filter(
    (one) => !given.includes(one) && one.name !== WHOLE_PLAN,
  );
  const guide = readFileSync(join(guidesFolder, "expert.md"), "utf8");
  return inLanguage(
    [instructionsOf(given), guide, openWhenTheyFit(root, later)].join("\n\n"),
  );
}

const isPage = (one: GuideFile) => one.name.endsWith(".md");

const wholePlanPage = (root: string): string =>
  instructionsOf(
    guideFiles(root, "expert").filter((one) => one.name === WHOLE_PLAN),
  );

function openWhenTheyFit(root: string, files: GuideFile[]): string {
  const folder = join(root, "scratch", "guides", "expert");
  if (existsSync(root)) writeGuide(files, folder);
  return [
    "Open one of these only when it fits what you look at:",
    ...files.map((one) => `- \`${join(folder, one.name)}\``),
  ].join("\n");
}

// When it is asked without anybody asking, and what is worth speaking up for:
// its own words, the description at the head of its SKILL.md (a project's own
// wins).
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
