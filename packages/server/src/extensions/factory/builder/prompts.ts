// What the coach and the builder are asked: only the task, the card and its
// conversation, and the status lines the factory understands. How to work
// through the board is the factory skill's guide (board.md), so it changes
// with the skills, not this code. The card's thread is the memory: each job
// gets the whole conversation instead of a saved session.

import { branchOf } from "../../../cards/cards.ts";
import { type BoardCard, reviewTimeline } from "./decide.ts";
import type { MergedLater } from "./main-check.ts";
import { type Message } from "../../../code-host.ts";
import { isFactory, readNote, stripMarker } from "./protocol.ts";
import { answerSection } from "./stop-reason.ts";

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
If the same failure comes back, or the access you have cannot provide the capability, stop at once with a \`factory_problem\` finish (STATUS: setup in a step that ends with a status line) instead of trying more.
Respect tool access rules and keep proof pending when it cannot be gathered.
If a capability is still missing, say what failed, what you tried, and what remains, then end the same way.
A missing way to check (no device or emulator, the app will not open) is never such a stop: carry on and mark what you could not see as not proven.
Use a \`needs_you\` finish (STATUS: blocked in a step that ends with a status line) for decisions that change the agreed outcome or authority only the owner can grant.
Write the focused structured question with the consequences of the options or the exact authority required.
Use your judgment for reversible implementation choices and missing run notes.`;
}

// Other cards may be worked on at the same time, each in a copy of its own.
function copyLine(copy: string): string {
  return `Your working copy is \`${copy}\`. Other cards may be worked on at the same time in other copies, each with its own settings, test database and ports: never touch theirs.`;
}

export function buildPrompt(
  card: BoardCard,
  continued: boolean,
  copy = "build",
  // What a later step sent back (the feature check's change list).
  sentBack: string | null = null,
): string {
  const earlier = continued
    ? "; earlier work on this branch exists: continue from it (read the run file first)"
    : "";
  const back = sentBack
    ? `\n\nA later step sent the work back with this. Fix it first, test-first, then finish as usual:\n\n${sentBack}`
    : "";
  const change = card.thread.some((m) => readNote(m.body) === "review-ready")
    ? `\n\nThe card was built before and its pull request is open: the owner asked for a change (their last words below). Build that change on the same branch; the pull request's description you write at the end stays about the whole card.`
    : "";
  return `${SHARED}

## Your task: building card #${String(card.number)}

Follow the guide's "Building" section and the \`implement\` skill.
You are on branch \`${branchOf(card.number)}\` in the factory's own working copy${earlier}.${change}${back}
${copyLine(copy)}

${cardText(card, reviewTimeline(card))}

${finishEnd()}`;
}

// How a build session ends: the typed finish, never a STATUS line.
function finishEnd(): string {
  return `## Your answer

End by calling the \`finish\` tool once, as your last act, with one of five results; it is refused until its fields are all there, in plain words:

- \`done\`: the whole scope is built and checked. \`description\` is the pull request's description.
  When before building anything you found that the card's problem no longer happens, or what it asks for is there already, on this branch with the newest main:
  say what you tried and what you saw, with \`already_done: true\`; the factory then closes the card without a pull request.
- \`continue\`: the scope is not finished and nothing is wrong (the session ran long): \`done\` and \`next\`.
- \`needs_you\`: only the owner can decide, or grant an authority: one \`question\`, \`why\` you cannot decide it, two to four \`answers\` each with what it \`means\` in practice, \`suggested\` (its letter) and what is \`finished\`.
- \`factory_problem\`: the factory or this computer failed (a tool, an install, access), not the card's own work: \`failed\`, \`tried\`, \`instead\`. Try the supported fix, then one other; the same failure again, or no way to get the capability, ends here.
- \`gave_up\`: you really cannot go on: \`done\`, \`missing\`, \`why\`.

Keep going until you are really stuck. A missing way to check (the app will not open, no simulator) is a trade-off for the pull request's description, never a stop: take the next-best way and mark what you could not see as unverified.`;
}

// A step of the build line after Implement, in the same conversation, or
// in one of its own (the feature check): what it is and its skill; a step
// that finds the work does not do what the card asks says so (back), and
// the work goes back.
export function stepPrompt(
  card: BoardCard,
  step: { name: string; about: string; skill?: string },
  input: { report: string | null } | null,
  // A conversation of its own, and whether it already checked this card.
  own: { own: boolean; again: boolean } = { own: false, again: false },
): string {
  const skill = step.skill ? ` Follow the \`${step.skill}\` skill.` : "";
  const report = input?.report
    ? `\n\nWhat came back to this step:\n\n${input.report}`
    : "";
  return `${SHARED}

## Your step: ${step.name}, card #${String(card.number)}

${step.about}${skill} You are on branch \`${branchOf(card.number)}\`, ${whose(own)}${report}

${cardText(card)}

${answerSection(["done", "back", "blocked", "setup"])}

\`back\`: ${own.own ? "the feature needs changes you cannot make in a few lines (make the small ones yourself); give the rest as a change list (what, where, the evidence: the steps, what happened, a screenshot), so the builder can make them" : "the work does not do what the card asks; say what you found, with how to see it again (the steps, what happened, a screenshot), so it can go back and be fixed"}.`;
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

${answerSection(["done", "already-fixed"])}

\`already-fixed\`: one of the cards above fixed what this card is about, or its feature is there already; say which card (as #number) and what you saw. \`done\`: none of them did, or you are not sure. A card taken again is judged as it stands now: what the owner asked for last counts.`;
}

// The feature check wrote a Proof the factory cannot read: the checker is
// told what is wrong, in its own conversation, and fixes the text only.
export function proofFormatPrompt(card: BoardCard, why: string): string {
  return `${SHARED}

## Your step: Fix the Proof's text, card #${String(card.number)}

The factory could not read the Proof in your Result: ${why}.

Change only the text of the Proof in the run file so that it can be read, keeping what you found and every verdict as it is, and commit it. Do not check the feature again.

${answerSection(["done", "blocked", "setup"])}`;
}

// Where the step stands: in the builder's conversation, or in its own.
function whose(own: { own: boolean; again: boolean }): string {
  if (!own.own) return "in the same conversation as the card's earlier steps.";
  const owner =
    " Read what the owner wrote on the card since you last stopped: it may say a proof is not needed (the `check-feature` skill, proof.md).";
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

${answerSection(["done", "blocked", "setup"])}`;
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

${answerSection(["done", "blocked", "setup"])}`;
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

${answerSection(["done", "blocked", "setup"])}`;
}

// Main moved while the card was built and now clashes with it: settled
// before the checks and the pull request.
export function newestMainPrompt(card: BoardCard): string {
  return `${SHARED}

## Your task: bring the newest main into card #${String(card.number)}

You are on branch \`${branchOf(card.number)}\`. The card is built, but main moved while you built it, and the two clash. Settle the clash only with the \`resolve-conflicts\` skill, keeping what both sides meant, and make sure the card's work still works with main's change. The checks run next.

${cardText(card, reviewTimeline(card))}

${answerSection(["done", "blocked", "setup"])}`;
}

// The latest main was merged into the branch and clashed: settled first.
export function clashPrompt(files: string[]): string {
  const list = files.map((file) => `- \`${file}\``).join("\n");
  return `## First: bringing main in

The factory merged the latest main into this branch and these files clash (or still carry conflict markers, \`<<<<<<<\` … \`>>>>>>>\`, from an earlier merge):

${list}

Follow the \`resolve-conflicts\` skill: settle them before anything else, then \`git commit\` (it finishes the merge, when one is open).`;
}

// For a turn that ended without its status line: the job is not done.
export const CARRY_ON = `Your turn ended without a STATUS line, so the job is not finished, and nothing you started keeps running once your turn ends: there is no "later" and no one to tell you a command finished.
Carry on now: run what you were waiting for in the foreground and wait for it, fix what fails and run it again, until the task is done. Then end with the STATUS line your task asked for.`;

// For a build session that ended without calling its finish tool.
export const FINISH_AGAIN = `Your turn ended without calling the \`finish\` tool, so the build is not finished: the factory cannot tell what happened.
Call \`finish\` now with your result: done, continue, needs_you, factory_problem or gave_up, with every field it asks for. Run anything you were waiting for in the foreground first.`;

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
