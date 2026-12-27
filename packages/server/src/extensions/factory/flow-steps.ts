// Factory's build line: what the builder does to a card from To do until it
// ends in Review or Done, step by step (core flow-step.ts). The runner takes
// the card and syncs it with main; Bolt builds it; the runner runs all tests;
// someone who didn't build it, in a conversation of its own, tries it; the
// runner opens the pull request, asks whether the card can be merged and
// merges. A conflict and red checks go to Bolt too, beside the line. Other
// extensions add their steps around these.

import type { FlowStepFile } from "@software-factory/core";

import { CONTINUE_SESSIONS } from "./builder/sessions.ts";

// How often a card goes back to the checks because its code, or main, changed
// after they passed, before it is left in Review.
export const MERGE_ROUNDS = 3;

export const FACTORY_FLOW: FlowStepFile[] = [
  {
    id: "take",
    name: "Take the card",
    about:
      "Takes a card from To do when the builder has a free place: moves it to In progress, says it started, and prepares the card's own copy and branch. A card someone works on by hand is left to them.",
    code: [
      "packages/server/src/extensions/factory/builder/take-guards.ts",
      "packages/server/src/extensions/factory/builder/claim.ts",
    ],
    phase: "prepare",
    who: "runner",
    icon: "inbox",
    does: [
      "Leaves a card whose branch is checked out somewhere else",
      "Moves the card to In progress and says it started",
      "Prepares the card's copy on branch factory/issue-N",
    ],
    ends: [{ when: "already merged", to: "done" }],
  },
  {
    id: "sync",
    name: "Sync with main",
    about:
      "Merges the newest main into the card's branch before any work, so the agent builds on the latest version.",
    code: ["packages/server/src/extensions/factory/builder/ready-on-main.ts"],
    phase: "prepare",
    who: "runner",
    icon: "merge",
    does: ["git fetch, git merge origin/main"],
    ends: [{ when: "upgraded already", to: "done" }],
  },
  {
    id: "resolve-conflicts",
    name: "Resolve conflicts",
    about:
      "Only when main conflicts with the card's branch: Bolt settles the clash, keeping what both sides meant.",
    code: [
      "packages/server/src/extensions/factory/builder/checks-step.ts",
      "packages/server/src/extensions/factory/builder/prompts.ts",
    ],
    phase: "prepare",
    who: "agent",
    icon: "conflict",
    skill: "build",
    // Main may move again while a clash is settled: a second clash gets
    // a second session before the owner is asked.
    limit: "1 session a round",
    fixes: { step: "sync", when: "conflict", rounds: 2 },
    fail: { when: "can't resolve", ask: true },
  },
  {
    id: "implement",
    name: "Build",
    about:
      "Bolt first looks whether there is still something to do. Then it builds the whole card, its own way.",
    code: [
      "packages/server/src/extensions/factory/builder/implement-sessions.ts",
      "packages/server/src/extensions/factory/builder/step-message.ts",
      "packages/server/src/extensions/factory/builder/step-tools.ts",
    ],
    does: [
      "Sends a session that ended without a word back to go on",
      "Tries again when something went wrong, and asks you the third time",
      "Commits what is left and keeps the card's page on its branch",
      "Sends Bolt what the git hooks refuse to commit, to fix",
    ],
    phase: "build",
    who: "agent",
    icon: "code",
    skill: "build",
    limit: `${String(CONTINUE_SESSIONS)} sessions in a row`,
    fail: { when: "blocked", ask: true },
    ends: [{ when: "already done", to: "done" }],
  },
  {
    id: "checks",
    name: "All tests",
    about:
      "Always, for every card: merges main again if it moved, runs each product's verify and the reports on everything the card changed (its docs too), and pushes through the git hooks. The same code is never tested twice. A refused push counts as red.",
    code: [
      "packages/server/src/extensions/factory/builder/checks-step.ts",
      "packages/server/src/extensions/factory/builder/checks.ts",
    ],
    phase: "verify",
    who: "runner",
    icon: "checks",
    does: [
      "git merge origin/main, if main moved",
      "npm run verify, for each product",
      "A test that fails in a file the card did not touch runs again alone",
      "The reports: library, extensions, knowledge, records",
      "git push, through the hooks",
    ],
  },
  {
    id: "fix-checks",
    name: "Fix the checks",
    about:
      "Only when the checks are red: Bolt fixes the cause, and the runner runs the checks again.",
    code: [
      "packages/server/src/extensions/factory/builder/checks-step.ts",
      "packages/server/src/extensions/factory/builder/prompts.ts",
    ],
    phase: "verify",
    who: "agent",
    icon: "wrench",
    skill: "build",
    limit: "1 session a round",
    fixes: { step: "checks", when: "red", rounds: 3 },
    fail: { when: "still red", ask: true },
  },
  {
    id: "check-feature",
    name: "Mimic tries it",
    about:
      "Mimic, who didn’t build it, uses it like a person would, in a conversation of its own, and finds out whether each point of the plan is true.",
    code: [
      "packages/server/src/extensions/factory/builder/try-step.ts",
      "packages/server/src/extensions/factory/builder/try-turn.ts",
      "packages/server/src/extensions/factory/builder/page.ts",
    ],
    does: [
      "Starts the card's copy of the product on ports of its own",
      "Where the card changes what gets built, first opens the built version without AI",
      "Keeps the page it writes, with its pictures",
      "Sends Mimic what the git hooks refuse to commit, to fix",
    ],
    phase: "test",
    who: "agent",
    icon: "eye",
    skill: "try-it",
    limit: "Twice back to Build",
    conversation: "own",
    fail: { when: "broken", back: "implement", rounds: 2 },
    // Only the card itself being unclear: what it cannot try stays open on
    // the card's page.
    asksWhen: "the card is unclear",
  },
  {
    id: "pull-request",
    name: "Open the pull request",
    about:
      "Opens or updates the pull request with the card's page and its pictures. A branch with no change from main has nothing to open: the card is Done. What Mimic changed is tested first, but for a card that merges by itself: the merge line tests it, once.",
    code: [
      "packages/server/src/extensions/factory/builder/hand-over.ts",
      "packages/server/src/extensions/factory/builder/pull-requests.ts",
    ],
    phase: "hand-over",
    who: "runner",
    icon: "pull-request",
    does: ["Opens or updates the pull request"],
    fail: {
      when: "code changed since its tests",
      back: "checks",
      rounds: MERGE_ROUNDS,
    },
    ends: [{ when: "nothing to change", to: "done" }],
  },
  {
    id: "proven",
    name: "Can it be merged?",
    about:
      "Goes by the word Mimic ended with and the ticks on its page. It never reads or corrects what the agent wrote.",
    code: [
      "packages/server/src/extensions/factory/builder/proven-step.ts",
      "packages/server/src/extensions/factory/builder/page.ts",
    ],
    phase: "hand-over",
    who: "runner",
    icon: "decision",
    does: [
      "Reads the word Mimic ended with and the ticks on the card's page",
      "Moves every other card to Review, where a person merges it",
    ],
    ends: [{ when: "no", to: "review" }],
  },
  {
    id: "merge",
    name: "Merge",
    about:
      "Merges only when all tests passed on exactly this code, with the newest main in it.",
    code: [
      "packages/server/src/extensions/factory/builder/merge-step.ts",
      "packages/server/src/extensions/factory/builder/merge-run.ts",
    ],
    phase: "hand-over",
    who: "runner",
    icon: "merge",
    does: [
      "git fetch: did all tests pass on this code, with the newest main?",
      "Merges the pull request and moves the card to Done",
      "When another computer merged in between and the code differs from what was checked, makes a card",
    ],
    fail: {
      when: "not tested as it is",
      back: "checks",
      rounds: MERGE_ROUNDS,
      then: "review",
    },
    ends: [
      { when: "merged", to: "done" },
      { when: "not merged", to: "review" },
    ],
  },
];
