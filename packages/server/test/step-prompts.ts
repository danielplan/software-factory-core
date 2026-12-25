// Which of the build line's steps a pretend agent was given, told from its
// first message.

const BUILD_WORDS = "(`ready`, `nothing to do`)";
const TRY_WORDS = "(`works`, `broken`, `needs you`)";

// Build's own turn on the card: not a clash, red tests or another task.
export const isBuild = (prompt: string) =>
  prompt.includes(BUILD_WORDS) && !prompt.includes("\n## This time\n");

// Told to carry on: the turn ended without `done` or `ask`.
export const isNudge = (prompt: string) =>
  prompt.includes("Your turn ended without `done` or `ask`");

export const isTry = (prompt: string) => prompt.includes(TRY_WORDS);

export const isRedTests = (prompt: string) =>
  prompt.includes("All tests ran before the pull request");

export const isClash = (prompt: string) =>
  /and these files clash|the two clash|still clash with main/.test(prompt);

export const isCard = (prompt: string, number: number) =>
  prompt.includes(`## The card: #${String(number)} `);
