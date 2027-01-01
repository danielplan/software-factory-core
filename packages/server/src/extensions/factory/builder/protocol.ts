// How the factory and its agents recognise each other's words on the board.
// The owner and the factory may post with the same account, so every
// factory comment ends with a hidden mark naming what kind of note it is.

import { withoutFinish } from "../../../cards/finish-mark.ts";
import { withoutHalt } from "./halt-note.ts";
import { withoutReviewMarks } from "./review-note.ts";

// A new kind of report on a card is a new kind here and in REPORTS, with its
// words in the card's history: written as `progress`, it reads as a session.
export const NOTES = [
  "question",
  "plan-agreed",
  "blocked",
  "setup-failed",
  "failed",
  // The copy's products did not start, so the feature check did not run:
  // what stopped them and what they wrote (check-ends.ts).
  "not-started",
  "started",
  "progress",
  "moved-back",
  "review-ready",
  // Merged by the builder: Try it says it works, or the owner pressed Merge.
  "merged",
  // Written by earlier releases when main had moved on and the card went
  // back to To do; still read on those cards, never written now.
  "merge-again",
  "fixed",
  "checks-failed",
  // The builder used its sessions in a row and is not finished yet: nothing
  // went wrong, and Continue gives it as many again.
  "out-of-sessions",
  // An earlier builder's answer to a question on a stuck card (Sprocket
  // answers those now): still read as the factory's, never the last word.
  "replied",
  // The answer to "did it work?", given in Kobble.
  "did-it-work",
  // Claude's usage limit: the card waits until it resets (untilOf).
  "paused",
  // The owner paused the card while it was building: it waits, copy and
  // branch kept, until the owner's word on it (Resume) or To do (holds.ts).
  "held",
  // The card's branch is open in a copy that is not the factory's: a person
  // works on it by hand, and the builder leaves the card to them (stuck,
  // with where: heldInOf).
  "by-hand",
  // The builder finished the card without changing anything (it was done
  // already): there is no pull request, and the card goes to Done.
  "nothing-to-change",
  // The owner's word, on a card in Review, that they tried what was not seen
  // and it works (review-answer.ts): the card's answer becomes "Ready to
  // merge" and Merge no longer asks.
  "tried",
  // Resolve brought the newest main in and all tests pass (merge-run.ts).
  "caught-up",
  // A merge or Resolve stopped and nothing is asked (halt.ts).
  "halted",
  // Whether parts of the card are still to do (cards/part-left.ts).
  "part",
  // Red in the merge line: Bolt mends it beside the line (merge-mend.ts).
  "mending",
  // Held before it was built: only Kobble can fix it (cards/readiness.ts).
  "kobbles",
] as const;
export type Note = (typeof NOTES)[number];

// The notes that say who has the card: every one but the reports.
export const REPORTS: readonly Note[] = [
  "progress",
  "not-started",
  "paused",
  "held",
  "replied",
  "part",
  "mending",
];
export const OWNING_NOTES: readonly Note[] = NOTES.filter(
  (note) => !REPORTS.includes(note),
);

// Notes in the planning conversation. "moved-back", "progress" and "started" only
// announce, so they are not the factory's last word.
export const CONVERSATION_NOTES: readonly Note[] = [
  "question",
  "plan-agreed",
  "blocked",
  "failed",
];

// A failure is a technical problem, not a word in the conversation: an
// agreed plan before it still counts, so moving the card to Ready again
// tries again.
export const AGREEMENT_NOTES: readonly Note[] = CONVERSATION_NOTES.filter(
  (note) => note !== "failed",
);

// An earlier factory's notes, marked with its own name before "factory:"
// ("<!-- acme-factory:started -->"), are read too, so its cards carry on.
const MARKER = /<!-- [a-z-]{0,40}factory:([a-z-]+) -->\s*$/;

export function markComment(text: string, note: Note): string {
  return `${text.trimEnd()}\n\n<!-- software-factory:${note} -->`;
}

export function readNote(body: string): Note | null {
  const note = MARKER.exec(body)?.[1];
  return note && (NOTES as readonly string[]).includes(note)
    ? (note as Note)
    : null;
}

// A pause's end and its reason, written in its comment:
// <!-- software-factory:until <ISO> --> and
// <!-- software-factory:reason <reason> -->.
const UNTIL = /<!-- software-factory:until (\S+) -->/;
const REASON = /<!-- software-factory:reason (\S+) -->/;

// Why a card pauses: Claude's usage limit, GitHub's hourly limit, a full
// disk, a program that cannot be run and a Kobble older than the project's
// stop every card, the others only their own.
export const PAUSE_REASONS = [
  "usage-limit",
  "github-slow",
  "github-limit",
  "claude-unreachable",
  // Too little room on the disk for a copy, its packages or its checks.
  "disk-full",
  // A program still runs in the folder an older Kobble built the card in.
  "folder-busy",
  // git or the agent's command cannot be run.
  "tool-missing",
  // The project is on a newer Kobble than the one running.
  "kobble-older",
  // Something went wrong: tried again in a little while (retries.ts).
  "try-again",
  // A download did not come through: tried again (halt.ts).
  "download",
] as const;
export type PauseReason = (typeof PAUSE_REASONS)[number];

export function pausedComment(
  text: string,
  until: Date,
  reason?: PauseReason,
): string {
  const why = reason ? `\n<!-- software-factory:reason ${reason} -->` : "";
  return markComment(
    `${text.trimEnd()}\n\n<!-- software-factory:until ${until.toISOString()} -->${why}`,
    "paused",
  );
}

export function untilOf(body: string): Date | null {
  const found = UNTIL.exec(body)?.[1];
  const date = found ? new Date(found) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

// The reason a pause says; none in a pause written before it was kept.
export function reasonOf(body: string): PauseReason | null {
  const found = REASON.exec(body)?.[1];
  return (PAUSE_REASONS as readonly string[]).includes(found ?? "")
    ? (found as PauseReason)
    : null;
}

// Where a card's branch is open by hand, written in the by-hand note:
// <!-- software-factory:held-in <folder, URI-encoded> -->.
const HELD_IN = /<!-- software-factory:held-in (\S+) -->/;

export function heldInComment(text: string, folder: string): string {
  return markComment(
    `${text.trimEnd()}\n\n<!-- software-factory:held-in ${encodeURIComponent(folder)} -->`,
    "by-hand",
  );
}

export function heldInOf(body: string): string | null {
  const found = HELD_IN.exec(body)?.[1];
  try {
    return found ? decodeURIComponent(found) : null;
  } catch {
    return null;
  }
}

// A question in a shape the Factory page can answer: what the card is
// about, where the factory is, the question in plain words, two to four
// answers each with what it means in practice, and the factory's
// suggestion. Written by the agent as a hidden block in its comment.
export type Ask = {
  about: string;
  where: string;
  question: string;
  answers: { key: string; answer: string; means: string }[];
  suggested: string | null;
  needs?: "authority";
  // The question is what should be true, not how: it is explored.
  goal?: true;
  // A newer decision overtook the card (cards/readiness.ts): the page says
  // it, and its ready answers, in the reader's language.
  overtaken?: true;
  // What kind of stop it is, as the asker said (ask.ts); none on a question
  // from before.
  kind?: "decide" | "need" | "cant";
  // What is behind Read more.
  more?: string;
};

const ASK_START = "<!-- software-factory:ask";
const ASK_END = "-->";

// Where the ask block is in a comment, with its JSON; none without one.
function askBlock(
  body: string,
): { from: number; to: number; json: string } | null {
  const from = body.indexOf(ASK_START);
  if (from === -1) return null;
  const end = body.indexOf(ASK_END, from + ASK_START.length);
  if (end === -1) return null;
  return {
    from,
    to: end + ASK_END.length,
    json: body.slice(from + ASK_START.length, end),
  };
}

// An ask as the hidden block the Factory page reads.
export function askMark(ask: Ask): string {
  return `${ASK_START} ${JSON.stringify(ask).replaceAll(">", "\\u003e")} ${ASK_END}`;
}

function withoutAsk(text: string): string {
  const block = askBlock(text);
  return block ? text.slice(0, block.from) + text.slice(block.to) : text;
}

export function readAsk(body: string): Ask | null {
  const found = askBlock(body)?.json;
  if (!found) return null;
  try {
    const read = JSON.parse(found) as Partial<Ask>;
    const answers = (read.answers ?? []).filter(
      (one) => typeof one.answer === "string" && one.answer.trim() !== "",
    );
    if (typeof read.question !== "string" || read.question.trim() === "")
      return null;
    return {
      about: typeof read.about === "string" ? read.about : "",
      where: typeof read.where === "string" ? read.where : "",
      question: read.question,
      answers: answers.slice(0, 4).map((one, at) => ({
        key:
          typeof one.key === "string" && one.key
            ? one.key
            : String.fromCharCode(65 + at),
        answer: one.answer,
        means: typeof one.means === "string" ? one.means : "",
      })),
      suggested: typeof read.suggested === "string" ? read.suggested : null,
      ...(read.needs === "authority" ? { needs: read.needs } : {}),
      ...askExtras(read),
    };
  } catch {
    return null;
  }
}

function askExtras({
  kind,
  more,
  goal,
  overtaken,
}: Partial<Ask>): Partial<Ask> {
  return {
    ...(goal === true ? { goal } : {}),
    ...(overtaken === true ? { overtaken } : {}),
    ...(kind === "decide" || kind === "need" || kind === "cant"
      ? { kind }
      : {}),
    ...(typeof more === "string" && more ? { more } : {}),
  };
}

// The question a stuck card puts to the owner. A comment noted `question` is
// one, with or without answers (its words, when it has no block). Any other
// note is one only with distinct outcomes, or naming an authority the
// factory cannot exercise: operational reports may carry an older ask block.
export function ownerAsk(body: string): Ask | null {
  const ask = readAsk(body);
  if (readNote(body) === "question") return ask ?? plainAsk(body);
  if (!ask) return null;
  // Asked with `ask`: always a question, whatever its answers.
  if (ask.kind) return ask;
  if (ask.needs === "authority" && ask.where.trim()) return ask;
  const outcomes = new Set(
    ask.answers
      .map((option) => option.means.trim().toLowerCase())
      .filter(Boolean),
  );
  return outcomes.size >= 2 ? ask : null;
}

function plainAsk(body: string): Ask {
  return {
    about: "",
    where: "",
    question: stripMarker(body),
    answers: [],
    suggested: null,
  };
}

export function isFactory(body: string): boolean {
  return readNote(body) !== null;
}

export function stripMarker(body: string): string {
  const match = MARKER.exec(body);
  const text = match ? body.slice(0, match.index).trimEnd() : body;
  const unmarked = withoutReviewMarks(text)
    .replace(UNTIL, "")
    .replace(REASON, "")
    .replace(HELD_IN, "");
  return withoutFinish(withoutHalt(withoutAsk(unmarked))).trimEnd();
}

// An agent names screenshots and files by their path in the repository;
// where the code lives they need links into the branch, which the code host
// makes.
export function linkRepositoryFiles(
  text: string,
  link: (path: string) => string,
): string {
  return text.replace(
    /\]\((?!https?:|#|mailto:)([^)\s]+)\)/g,
    (_all, path: string) => `](${link(path.replace(/^\.?\//, ""))})`,
  );
}
