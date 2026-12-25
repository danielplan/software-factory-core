// How each step of the build line may end: every agent step reports through
// the `finish` tool (finish-tool.ts) with one of these results. What an
// ending offers is said once, here, for the prompt and for the tool.

export const ENDINGS = {
  // Implement: a session of the card's build.
  build: ["done", "continue", "needs_you", "factory_problem", "gave_up"],
  // A step that looks at the work and may send it back.
  step: ["done", "back", "needs_you", "factory_problem", "gave_up"],
  // The feature check: its `done` carries what it saw of each promise.
  check: ["done", "back", "needs_you", "factory_problem", "gave_up"],
  // A piece of work asked for: a clash, red checks, the knowledge base.
  task: ["done", "needs_you", "factory_problem", "gave_up"],
  // The look at main before Implement.
  main: ["done", "already_fixed"],
} as const;

export type Ending = keyof typeof ENDINGS;
export type StepResult = (typeof ENDINGS)[Ending][number];

// Answers to a question: two to four.
export const ANSWERS = { min: 2, max: 4 } as const;

const DONE: Record<Ending, string> = {
  build: [
    "the whole scope is built and checked. `description` is the pull request's description;",
    "`pictures` holds the pictures of what changed on screen (a before and its after, a new screen, the steps of a flow), each with a caption: the factory lays them out, so `description` holds none;",
    "`not_proven` lists what you did not test or could not see on screen that touches a promise of the card, each with why.",
    "When before building anything you found that the card's problem no longer happens, or what it asks for is there already, on this branch with the newest main: say what you tried and what you saw, with `already_done: true`; the factory then closes the card without a pull request",
  ].join(" "),
  step: "the step's work is done. `description` says what you did",
  check: [
    "you checked the feature. `promises` has every promise of the card with its `verdict` (`proven` or `not-proven`) and what you saw, `description` says what was built;",
    "`limited`, `waived`, `not_checked`, `next_step` and `try_it` only where they apply (the `check-feature` skill).",
    "The factory writes the Proof from it.",
    "A promise that is `not-proven` stops the card unless the check was `limited`, the owner `waived` the proof, or your `next_step` is `broken`",
  ].join(" "),
  task: "the task is finished. `description` says what you did",
  main: "none of them fixed it, or you are not sure. `description` says what you looked at",
};

const OTHERS: Record<Exclude<StepResult, "done">, string> = {
  continue:
    "the scope is not finished, nothing blocks you and still you cannot go on in this turn (a long build or a full context is no reason: go on): `done` and `next`",
  back: [
    "the work does not do what the card asks and has to be changed first:",
    "`changes`, most important first, each with what to change, where, and the evidence (the steps, what happened, a screenshot)",
  ].join(" "),
  already_fixed:
    "one of the cards above fixed what this card is about, or its feature is there already: `description` says which card (as #number) and what you saw",
  needs_you: [
    `only the owner can decide or grant it: one \`question\`, \`why\` you cannot decide it, ${String(ANSWERS.min)} to ${String(ANSWERS.max)} \`answers\` each with what it \`means\` in practice,`,
    `\`suggested\` (the letter A, B, … for your pick) and what is \`finished\`.`,
    "When the question is what should be true, not how to build it (the card asks for something that was decided otherwise, or building it would change what people get), add `about_goal: true`: the team then explores it",
  ].join(" "),
  factory_problem:
    "the factory or this computer failed (a tool, an install, access), not the card's own work: `failed`, `tried`, `instead`. Try the supported fix, then one other; the same failure again, or no way to get the capability, ends here",
  gave_up: "you really cannot go on: `done`, `missing`, `why`",
};

// Each result the ending offers, with when it is right and its fields.
export function resultLines(ending: Ending): string[] {
  return ENDINGS[ending].map(
    (result) =>
      `\`${result}\`: ${result === "done" ? DONE[ending] : OTHERS[result]}.`,
  );
}

// The last section of a step's prompt.
export function answerSection(ending: Ending): string {
  const list = resultLines(ending)
    .map((line) => `- ${line}`)
    .join("\n");
  return `## Your answer

End by calling the \`finish\` tool once, as your last act, with one of these results. The factory reads only that call, never your last words or a file's headings; a call with something missing is refused and says what, so correct it and call again:

${list}

Keep going until you are really stuck.`;
}
