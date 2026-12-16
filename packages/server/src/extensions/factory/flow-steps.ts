// Factory's build line: what the builder does to a card from To do to
// Review, step by step (core flow-step.ts). The runner takes the card and
// syncs it with main; the agent looks whether main already fixed it, implements it and refactors it; a checker
// with fresh eyes, in a conversation of its own, checks the feature once;
// the agent records what it learned; the runner runs the checks on all of
// it and opens the pull request. A conflict and red checks each have a
// fixer beside the line. Other extensions add their steps around these.

import type { FlowStepFile } from "@software-factory/core";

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
      "Looks whether a card merged on the newest main since this card was made already fixed what it is about, so nothing is built twice.",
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
    name: "Implement",
    about:
      "Builds the card test-first from its plan and run file, starting from the agreed prototype's code when the card names one. A long card carries on in the next session.",
    phase: "build",
    who: "agent",
    icon: "code",
    skill: "implement",
    limit: "Up to 3 sessions",
    fail: { when: "blocked", ask: true },
  },
  {
    id: "refactor",
    name: "Refactor",
    about:
      "Reviews what was built against its purpose and callers and makes the small changes that make the next one easier. No new behaviour. Once per card: work the feature check sends back goes straight to the check again.",
    phase: "build",
    who: "agent",
    icon: "sparkles",
    skill: "refactor",
    limit: "1 session, once",
    once: true,
  },
  {
    id: "check-feature",
    name: "Check the feature",
    about:
      "A checker that did not build it, in a conversation of its own, lists every promise of the card and proves each one in the running product, as a person would see it (a reload, a version number or an API answer is never proof): it clicks each flow the card adds through to the end, against the agreed prototype when the card has one, otherwise against what the card says it should do and how. It looks at the bigger picture first (does it fit the product, do the screens around it still work, is anything missing), then at the details that matter. Small things (a word, spacing, a missed translation) it changes itself; what needs more goes back to implementing as a change list; a card that touches the AI is checked against the real AI, in a situation the checker makes for it, where the copy reaches one; a flow that needs a signed-in account or an AI service the copy cannot reach, with no stand-in, is checked as far as it goes (the check is limited, and the card waits for the owner in Review with what was not tried); a promise it cannot prove stops the card for the owner (never done), and a feature it could not click through for any other reason does too (couldn't test); it also leaves its journeys, screenshots and how to try it for the pull request.",
    phase: "test",
    who: "agent",
    icon: "eye",
    skill: "check-feature",
    limit: "1 session a round",
    conversation: "own",
    fail: { when: "needs changes", back: "implement", rounds: 2 },
    // Blocked: it could not click the main flow through to the end (a
    // missing account or stand-in only limits the check instead).
    asksWhen: "couldn't test",
  },
  {
    id: "record-learnings",
    name: "Record learnings",
    about:
      "Writes down what the run taught (what exists, how to run it, traps) so the next card starts from it.",
    phase: "hand-over",
    who: "agent",
    icon: "book",
    skill: "record-learnings",
    limit: "1 session",
  },
  {
    id: "checks",
    name: "Run the checks",
    about:
      "Merges main again if it moved, runs each product's verify and the reports on everything the card changed (its docs too), and pushes through the git hooks. A refused push counts as red.",
    phase: "hand-over",
    who: "runner",
    icon: "checks",
    does: [
      "git merge origin/main, if main moved",
      "npm run verify, for each product",
      "The reports: library, extensions, knowledge, records",
      "git push, through the hooks",
    ],
  },
  {
    id: "fix-checks",
    name: "Fix the checks",
    about:
      "Only when the checks are red: reads what failed and fixes its cause, then the runner runs the checks again.",
    phase: "hand-over",
    who: "agent",
    icon: "wrench",
    skill: "fix-checks",
    limit: "1 session a round",
    fixes: { step: "checks", when: "red", rounds: 3 },
    fail: { when: "still red", ask: true },
  },
  {
    id: "pull-request",
    name: "Open the pull request",
    about:
      "Opens or updates the pull request with the description and screenshots, says it's ready, and moves the card to Review.",
    phase: "hand-over",
    who: "runner",
    icon: "pull-request",
    does: [
      "Opens or updates the pull request",
      "Says on the card it's ready for review",
      "Moves the card to Review",
    ],
  },
];
