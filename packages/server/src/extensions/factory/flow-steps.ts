// Factory's build line: what the builder does to a card from To do until it
// ends in Review or Done, step by step (core flow-step.ts). The runner takes
// the card and syncs it with main; the agent looks whether main already fixed
// it and builds it (tidying up and writing down what it learned); the runner
// runs all tests; a checker with fresh eyes, in a conversation of its own,
// tries it; the runner opens the pull request, asks whether everything is
// proven and merges. A conflict and red checks each have a fixer beside the
// line. Other extensions add their steps around these.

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
    phase: "prepare",
    who: "runner",
    icon: "inbox",
    does: [
      "Leaves a card whose branch is checked out somewhere else",
      "Moves the card to In progress and says it started",
      "Prepares the card's copy on branch factory/issue-N",
    ],
    asksWhen: "it was merged into another card",
    ends: [{ when: "already merged", to: "done" }],
  },
  {
    id: "sync",
    name: "Sync with main",
    about:
      "Merges the newest main into the card's branch before any work, so the agent builds on the latest version.",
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
      "Only when main conflicts with the card's branch: resolves the conflicting files keeping what both sides meant, and runs the tests.",
    phase: "prepare",
    who: "agent",
    icon: "conflict",
    skill: "resolve-conflicts",
    // Main may move again while a clash is settled: a second clash gets
    // a second session before the owner is asked.
    limit: "1 session a round",
    fixes: { step: "sync", when: "conflict", rounds: 2 },
    fail: { when: "can't resolve", ask: true },
  },
  {
    id: "check-main",
    name: "Check if main fixes it",
    about: [
      "Looks whether a card merged on the newest main since this card was made or first taken already fixed what it is about, so nothing is built twice.",
      "Only when something was merged since (a plain look at main's history); then a short look at those cards.",
      "A match sends the card back to the team, naming the card that fixed it.",
    ].join(" "),
    phase: "prepare",
    who: "agent",
    icon: "eye",
    skill: "check-main",
    limit: "1 short turn, only when needed",
    fail: { when: "already fixed", ask: true },
  },
  {
    id: "implement",
    name: "Build",
    about: [
      "Builds the whole plan test-first in one go, from the card and its run file, starting from the agreed prototype's code when the card names one, running only the tests near its change.",
      "Then tidies up what it built and writes down what it learned.",
      "When it stops early with nothing wrong, it is sent straight on.",
    ].join(" "),
    phase: "build",
    who: "agent",
    icon: "code",
    skill: "implement",
    limit: `Up to ${String(CONTINUE_SESSIONS)} sessions`,
    fail: { when: "blocked", ask: true },
    ends: [{ when: "already done", to: "done" }],
  },
  {
    id: "checks",
    name: "All tests",
    about:
      "Always, for every card: merges main again if it moved, runs each product's verify and the reports on everything the card changed (its docs too), and pushes through the git hooks. The same code is never tested twice. A refused push counts as red.",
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
      "Only when the checks are red: reads what failed and fixes its cause, then the runner runs the checks again.",
    phase: "verify",
    who: "agent",
    icon: "wrench",
    skill: "fix-checks",
    limit: "1 session a round",
    fixes: { step: "checks", when: "red", rounds: 3 },
    fail: { when: "still red", ask: true },
  },
  {
    id: "check-feature",
    name: "Try it",
    about:
      "Checks what tests cannot show. A checker that did not build it, in a conversation of its own, lists every promise of the card and proves each one. Where there is something to see, it uses the running product, 15 minutes at most, as a person would see it (a reload, a version number or an API answer is never proof): it clicks each flow the card adds through to the end, against the agreed prototype when the card has one, otherwise against what the card says it should do and how. Where there is nothing to see, it reads the change and the tests and opens no browser. For a bug it says whether the cause was corrected or only covered up. It looks at the bigger picture first (does it fit the product, do the screens around it still work, is anything missing), then at the details that matter. Small things (a word, spacing, a missed translation) it changes itself; what needs more goes back to Build as a change list; a card that touches the AI is checked against the real AI, in a situation the checker makes for it, where the copy reaches one; a flow that needs a signed-in account or an AI service the copy cannot reach, with no stand-in, is checked as far as it goes (the check is limited, and the card waits for the owner in Review with what was not tried); what it has no way to look at (no device, the app will not open) is never a stop: the card goes to Review marked not proven; it also leaves its journeys, screenshots and how to try it for the pull request.",
    phase: "test",
    who: "agent",
    icon: "eye",
    skill: "check-feature",
    limit: "1 session a round",
    conversation: "own",
    fail: { when: "needs changes", back: "implement", rounds: 2 },
    // Blocked: the card itself is unclear (a feature it cannot click
    // through only limits the check).
    asksWhen: "the card is unclear",
  },
  {
    id: "pull-request",
    name: "Open the pull request",
    about:
      "Opens or updates the pull request with the description, what is still open and the screenshots. A branch with no change from main has nothing to open: the card is Done.",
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
    name: "Everything proven?",
    about:
      "Yes only when the feature check proved every promise, looked at all of it and listed nothing as not checked, and Auto-merge is on; your Merge counts as the yes. Else the card is in Review, with what is open.",
    phase: "hand-over",
    who: "runner",
    icon: "decision",
    does: [
      "Reads the feature check's kept result",
      "Says on the card what is open and why, and moves it to Review",
    ],
    ends: [{ when: "no", to: "review" }],
  },
  {
    id: "merge",
    name: "Merge",
    about:
      "Merges the pull request, only when all tests have passed on exactly this code, with the newest main in it. The last step: nothing runs after it.",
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
