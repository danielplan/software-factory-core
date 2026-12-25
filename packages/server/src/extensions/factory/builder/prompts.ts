// What the coach and the builder are asked: only the task, the card and its
// conversation, and the results it may end with (endings.ts). How to work
// through the board is the factory skill's guide (board.md), so it changes
// with the skills, not this code. The card's thread is the memory: each job
// gets the whole conversation instead of a saved session.

import { branchOf } from "../../../cards/cards.ts";
import { type BoardCard, reviewTimeline } from "./decide.ts";
import type { MergedLater } from "./main-check.ts";
import { type Message } from "../../../code-host.ts";
import { isFactory, readNote, stripMarker } from "./protocol.ts";
import type { EarlierWork } from "./run-file.ts";
import { answerSection, type Ending } from "./endings.ts";

const GUIDE =
  "the factory skill's guide board.md (in .claude/skills/factory/ or .agents/skills/factory/)";

const SHARED = `You are the software factory, started on the owner's computer while nobody watches.
Read ${GUIDE} first and follow it: it has the rules for working through the board and for this task.`;

// What a builder's conversation is told first: the card is the owner's
// approved request, checks it asks to change included, reviewed in its pull
// request; what the session refuses is asked on the card, never got round.
export function goAhead(card: number): string {
  return `## The go-ahead

Card #${String(card)} is approved work: the owner moved it to To do, the go-ahead to build it, and its plan (on the card and in the run file) is what they asked for. That includes changes the card asks for to tests, checks, git hooks or when the checks run: make them as planned. Nothing is pushed until the factory's own checks pass, and the owner reviews every change in the pull request.
Use the tools and authority already supplied. For setup failures, try supported recovery and work on any independent parts.
Try only twice per failure: the supported fix, then one other supported tool.
If the same failure comes back, or the access you have cannot provide the capability, stop at once with a \`factory_problem\` finish instead of trying more.
Respect tool access rules and keep proof pending when it cannot be gathered.
If a capability is still missing, say what failed, what you tried, and what remains, then end the same way.
A missing way to check (no device or emulator, the app will not open) is never such a stop: carry on and mark what you could not see as not proven.
Use a \`needs_you\` finish for decisions that change the agreed outcome or authority only the owner can grant.
Write the focused structured question with the consequences of the options or the exact authority required.
Use your judgment for reversible implementation choices and missing run notes.`;
}

// Other cards may be worked on at the same time, each in a copy of its own.
function copyLine(copy: string): string {
  return `Your working copy is \`${copy}\`. Other cards may be worked on at the same time in other copies, each with its own settings, test database and ports: never touch theirs.`;
}

export function buildPrompt(
  card: BoardCard,
  // Earlier work on the card's branch; none for a new card.
  earlier: EarlierWork | null,
  copy = "build",
  // What a later step sent back (the feature check's change list).
  sentBack: string | null = null,
): string {
  const back = sentBack
    ? `\n\nA later step sent the work back with this. Fix it first, test-first, then finish as usual:\n\n${sentBack}`
    : "";
  const change = card.thread.some((m) => readNote(m.body) === "review-ready")
    ? `\n\nThe card was built before and its pull request is open: the owner asked for a change (their last words below). Build that change on the same branch; the pull request's description you write at the end stays about the whole card.`
    : "";
  return `${SHARED}

## Your task: building card #${String(card.number)}

Follow the guide's "Building" section and the \`implement\` skill.
You are on branch \`${branchOf(card.number)}\` in the factory's own working copy${continueFrom(card.number, earlier)}.${change}${back}
${copyLine(copy)}

${cardText(card, reviewTimeline(card))}

${answerSection("build")}`;
}

// The next session in a row, in the same conversation: it has the card, the
// guide and the ways to end already, so only what to do now.
export function goOnPrompt(card: BoardCard): string {
  return `## Go on: card #${String(card.number)}

The card is not finished and nothing blocks you: go on with what is still open, in your working copy on branch \`${branchOf(card.number)}\`. Read the run file first: it says where you are. Finish when the whole plan is built, or when something really blocks you.`;
}

// How a continued card goes on: from its run file, or, when the copy has
// none, from what the branch holds and the card's plan.
function continueFrom(card: number, earlier: EarlierWork | null): string {
  if (!earlier) return "";
  const exists = "; earlier work on this branch exists: continue from it";
  if (earlier.hasRunFile) return `${exists} (read the run file first)`;
  const file = `${earlier.runsFolder}/issue-${String(card)}-short-name.md`;
  return `${exists}. Your copy has no run file for this card, so do not look for one and do not stop for it: check what the branch already holds (its commits and changes against the base branch), open a new run file \`${file}\` from the card's plan and carry on`;
}

// A step of the build line after Implement, in the same conversation, or
// in one of its own (the feature check): what it is and its skill; a step
// that finds the work does not do what the card asks says so (back), and
// the work goes back.
export function stepPrompt(
  card: BoardCard,
  step: { name: string; about: string; skill?: string },
  input: { report: string | null } | null,
  // A conversation of its own, whether it already checked this card, and how
  // it may end.
  own: { own: boolean; again: boolean; ending: Ending } = {
    own: false,
    again: false,
    ending: "step",
  },
): string {
  const skill = step.skill ? ` Follow the \`${step.skill}\` skill.` : "";
  const report = input?.report
    ? `\n\nWhat came back to this step:\n\n${input.report}`
    : "";
  return `${SHARED}

## Your step: ${step.name}, card #${String(card.number)}

${step.about}${skill} You are on branch \`${branchOf(card.number)}\`, ${whose(own)}${report}

${cardText(card)}

${answerSection(own.ending)}

\`back\`, here: ${own.own ? "the feature needs changes you cannot make in a few lines (make the small ones yourself); give the rest as a change list (what, where, the evidence: the steps, what happened, a screenshot), so the builder can make them" : "the work does not do what the card asks; say what you found, with how to see it again (the steps, what happened, a screenshot), so it can go back and be fixed"}.`;
}

// Before Implement: cards were merged on main since this one was made; did
// one of them fix what this card is about?
export function mainCheckPrompt(
  card: BoardCard,
  merged: MergedLater[],
  step: { name: string; skill?: string },
): string {
  const list = merged
    .map((one) => {
      const named = one.card === null ? "" : `#${String(one.card)}: `;
      return `- ${named}${one.title} (pull request #${String(one.pullRequest)}, commit ${one.hash.slice(0, 10)})`;
    })
    .join("\n");
  return `${SHARED}

## Your step: ${step.name}, card #${String(card.number)}

Follow the \`${step.skill ?? "check-main"}\` skill. You are on branch \`${branchOf(card.number)}\`, with the newest main merged in, in the same conversation as the card's earlier steps. Build nothing here.

These were merged on main after the card was made (or after it was first taken, older pull requests too), newest first:

${list}

${cardText(card)}

A card taken again is judged as it stands now: what the owner asked for last counts.

${answerSection("main")}`;
}

// Where the step stands: in the builder's conversation, or in its own.
function whose(own: { own: boolean; again: boolean }): string {
  if (!own.own) return "in the same conversation as the card's earlier steps.";
  const owner =
    " Read what the owner wrote on the card since you last stopped: it may say a proof is not needed (the `check-feature` skill, owner.md).";
  if (own.again)
    return `and the builder has worked on what you sent back. Check that each change you asked for is made, then the feature once more as a whole. Proven needs your own check in this round: what the builder or anyone else reports only says what to check.${owner}`;
  return `in a conversation of your own: you did not build this. Read the card, the run file and the branch's changes (\`git diff\` against the base branch) before you try it.${owner}`;
}

// The newest main clashes with the card's branch: settled first.
export function resolvePrompt(card: BoardCard, files: string[]): string {
  return `${SHARED}

## Your step: resolve conflicts, card #${String(card.number)}

You are on branch \`${branchOf(card.number)}\`. ${clashPrompt(files)}

${cardText(card)}

${answerSection("task")}`;
}

// What a run file says when the knowledge base has nothing to change.
export const NOTHING_TO_KEEP = "Knowledge base: nothing to change, because";

// The knowledge base left out: one round of keeping it before the
// pull request.
export function knowledgePrompt(card: BoardCard, copy = "build"): string {
  return `${SHARED}

## Your task: the knowledge base for card #${String(card.number)}

The work on branch \`${branchOf(card.number)}\` is built, but it changes code and none of the knowledge files (docs/, BLUEPRINT.md, AGENTS.md). Bring the feature pages and the blueprint in line with what was built (the \`implement\` skill says how), and write what the run taught with the \`record-learnings\` skill (conventions, lessons, decisions, and design rules the team gave), then run the knowledge base's checks and commit. Only when truly nothing there needs to change, write one line in the run file instead: "${NOTHING_TO_KEEP} …" with the reason, and commit it.
${copyLine(copy)}

${cardText(card)}

${answerSection("task")}`;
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

${answerSection("task")}`;
}

// Main moved while the card was built and now clashes with it: settled
// before the checks and the pull request.
export function newestMainPrompt(card: BoardCard): string {
  return `${SHARED}

## Your task: bring the newest main into card #${String(card.number)}

You are on branch \`${branchOf(card.number)}\`. The card is built, but main moved while you built it, and the two clash. Settle the clash only with the \`resolve-conflicts\` skill, keeping what both sides meant, and make sure the card's work still works with main's change. The checks run next.

${cardText(card, reviewTimeline(card))}

${answerSection("task")}`;
}

// The latest main was merged into the branch and clashed: settled first.
export function clashPrompt(files: string[]): string {
  const list = files.map((file) => `- \`${file}\``).join("\n");
  return `## First: bringing main in

The factory merged the latest main into this branch and these files clash (or still carry conflict markers, \`<<<<<<<\` … \`>>>>>>>\`, from an earlier merge):

${list}

Follow the \`resolve-conflicts\` skill: settle them before anything else, then \`git commit\` (it finishes the merge, when one is open).`;
}

// For a turn that ended without calling its finish tool.
export const FINISH_AGAIN = `Your turn ended without calling the \`finish\` tool, so the job is not finished: the factory cannot tell what happened. Nothing you started keeps running once your turn ends: there is no "later" and no one to tell you a command finished.
Carry on now: run what you were waiting for in the foreground and wait for it, until the task is done. Then call \`finish\` with your result and every field it asks for.`;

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
