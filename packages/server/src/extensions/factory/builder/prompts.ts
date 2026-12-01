// What the coach and the builder are asked: only the task, the card and its
// conversation, and the status lines the factory understands. How to work
// through the board is the factory skill's guide (board.md), so it changes
// with the skills, not this code. The card's thread is the memory: each job
// gets the whole conversation instead of a saved session.

import { branchOf } from "../../../cards/cards.ts";
import { type BoardCard, reviewTimeline } from "./decide.ts";
import { type Message } from "../../../code-host.ts";
import { isFactory, stripMarker } from "./protocol.ts";

const GUIDE =
  "the factory skill's guide board.md (in .claude/skills/factory/ or .agents/skills/factory/)";

const SHARED = `You are the software factory, started on the owner's computer while nobody watches.
Read ${GUIDE} first and follow it: it has the rules for working through the board and for this task.`;

// Other cards may be worked on at the same time, each in a copy of its own.
function copyLine(copy: string): string {
  return `Your working copy is \`${copy}\`. Other cards may be worked on at the same time in other copies, each with its own settings, test database and ports: never touch theirs.`;
}

export function buildPrompt(
  card: BoardCard,
  continued: boolean,
  copy = "build",
  // What a later step sent back (a bug the persona hit, a demo that did
  // not work).
  sentBack: string | null = null,
): string {
  const earlier = continued
    ? "; earlier work on this branch exists: continue from it (read the run file first)"
    : "";
  const back = sentBack
    ? `\n\nA later step sent the work back with this. Fix it first, test-first, then finish as usual:\n\n${sentBack}`
    : "";
  return `${SHARED}

## Your task: building card #${String(card.number)}

The owner approved the plan by moving the card to **Ready**. Follow the guide's "Building" section and the \`implement\` skill.
You are on branch \`${branchOf(card.number)}\` in the factory's own working copy${earlier}.${back}
${copyLine(copy)}

${cardText(card)}

${answer("done", "blocked", "continue")}`;
}

// A step of the build line after Implement, in the same conversation: what
// it is and its skill; a step that finds the work does not do what the card
// asks says so (back), and the work goes back.
export function stepPrompt(
  card: BoardCard,
  step: { name: string; about: string; skill?: string },
  input: { report: string | null } | null,
): string {
  const skill = step.skill ? ` Follow the \`${step.skill}\` skill.` : "";
  const report = input?.report
    ? `\n\nWhat came back to this step:\n\n${input.report}`
    : "";
  return `${SHARED}

## Your step: ${step.name}, card #${String(card.number)}

${step.about}${skill} You are on branch \`${branchOf(card.number)}\`, in the same conversation as the card's earlier steps.${report}

${cardText(card)}

${answer("done", "back", "blocked")}

\`back\`: the work does not do what the card asks; say what you found, with how to see it again (the steps, what happened, a screenshot), so it can go back and be fixed.`;
}

// The newest main clashes with the card's branch: settled first.
export function resolvePrompt(card: BoardCard, files: string[]): string {
  return `${SHARED}

## Your step: resolve conflicts, card #${String(card.number)}

You are on branch \`${branchOf(card.number)}\`. ${clashPrompt(files)}

${cardText(card)}

${answer("done", "blocked")}`;
}

// What a run file says when the knowledge base has nothing to change.
export const NOTHING_TO_KEEP = "Knowledge base: nothing to change, because";

// The knowledge base left out: one round of keeping it before the
// pull request.
export function knowledgePrompt(card: BoardCard, copy = "build"): string {
  return `${SHARED}

## Your task: the knowledge base for card #${String(card.number)}

The work on branch \`${branchOf(card.number)}\` is built, but it changes code and none of the knowledge files (docs/, BLUEPRINT.md, AGENTS.md). Bring the feature pages and the blueprint in line with what was built (the \`implement\` skill says how), and write what the run taught with the \`record-learnings\` skill (conventions, lessons, the design guide, decisions), then run the knowledge base's checks and commit. Only when truly nothing there needs to change, write one line in the run file instead: "${NOTHING_TO_KEEP} …" with the reason, and commit it.
${copyLine(copy)}

${cardText(card)}

${answer("done", "blocked")}`;
}

export function feedbackPrompt(card: BoardCard, copy = "build"): string {
  return `${SHARED}

## Your task: review comments on card #${String(card.number)}

The work is in pull request #${String(card.pullRequest?.number ?? "")} on branch \`${branchOf(card.number)}\`, and the card is in **Review**. Follow the guide's "Review comments" section.
${copyLine(copy)}

${cardText(card, reviewTimeline(card))}

${answer("done", "blocked")}`;
}

export function fixChecksPrompt(
  card: BoardCard,
  report: string,
  round: number,
  rounds: number,
): string {
  return `${SHARED}

## Your task: make the checks pass for card #${String(card.number)} (round ${String(round)} of ${String(rounds)})

You are on branch \`${branchOf(card.number)}\`. The factory ran the checks before the pull request, and these failed. There is no pull request until every one passes. Follow the \`fix-checks\` skill: every red check is yours to fix, also one that already failed before your change.

${report}

${cardText(card, reviewTimeline(card))}

${answer("done", "blocked")}`;
}

// Main moved while the card was built and now clashes with it: settled
// before the checks and the pull request.
export function newestMainPrompt(card: BoardCard): string {
  return `${SHARED}

## Your task: bring the newest main into card #${String(card.number)}

You are on branch \`${branchOf(card.number)}\`. The card is built, but main moved while you built it, and the two clash. Settle the clash only with the \`resolve-conflicts\` skill, keeping what both sides meant, and make sure the card's work still works with main's change. The checks run next.

${cardText(card, reviewTimeline(card))}

${answer("done", "blocked")}`;
}

// The latest main was merged into the branch and clashed: settled first.
export function clashPrompt(files: string[]): string {
  const list = files.map((file) => `- \`${file}\``).join("\n");
  return `## First: bringing main in

The factory merged the latest main into this branch and these files clash:

${list}

Follow the \`resolve-conflicts\` skill: settle them before anything else, then \`git commit\` to finish the merge.`;
}

// For a turn that ended without its status line: the job is not done.
export const CARRY_ON = `Your turn ended without a STATUS line, so the job is not finished, and nothing you started keeps running once your turn ends: there is no "later" and no one to tell you a command finished.
Carry on now: run what you were waiting for in the foreground and wait for it, fix what fails and run it again, until the task is done. Then end with the STATUS line your task asked for.`;

function answer(...statuses: string[]): string {
  const lines = statuses.map((s) => `\`STATUS: ${s}\``).join(" or ");
  return `## Your answer\n\nEnd with exactly one of these last lines: ${lines}.`;
}

function cardText(card: BoardCard, thread: Message[] = card.thread): string {
  const said = thread
    .map((m) => {
      const who = isFactory(m.body)
        ? "The factory (you, earlier)"
        : "The owner";
      const where = m.where === "card" ? "" : " on the pull request";
      return `### ${who}${where}, ${m.at}\n\n${stripMarker(m.body).trim()}`;
    })
    .join("\n\n");
  return `## The card: #${String(card.number)} ${card.title}

${card.url}

${card.body.trim() || "(no text)"}

## The conversation so far

${said || "(no comments yet)"}`;
}
