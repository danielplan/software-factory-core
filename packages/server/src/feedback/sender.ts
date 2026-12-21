// The factory's own report to Kobble's feedback board, for a problem with
// Kobble itself the builder ran into (decision 0092): sent only while the
// team lets Kobble's problems go by themselves, checked for the team's words
// and secrets like every report (report.ts). Answers where the post is, or
// null when nothing was sent.

import { type ReportBoard, type ReportInput, report } from "./report.ts";
import type { TeamWords } from "./team-words.ts";

export type ToKobble = (input: ReportInput) => Promise<string | null>;

export function kobbleSender(options: {
  board: ReportBoard;
  words: () => TeamWords;
  version: string;
  // The team's switch, read for each report.
  byItself: () => boolean;
}): ToKobble {
  return async (input) => {
    if (!options.byItself()) return null;
    const done = await report(
      options.board,
      options.words(),
      options.version,
      input,
      "the factory",
    );
    return done.url;
  };
}
