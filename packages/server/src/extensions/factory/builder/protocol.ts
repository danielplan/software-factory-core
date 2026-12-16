// How the factory and its agents recognise each other's words on the board.
// The owner and the factory may post with the same account, so every
// factory comment ends with a hidden mark naming what kind of note it is;
// an agent ends its answer with a line "STATUS: <value>".

export const NOTES = [
  "question",
  "plan-agreed",
  "blocked",
  "failed",
  "started",
  "progress",
  "moved-back",
  "review-ready",
  // Merged on green: every check passed, the builder merged it itself.
  "merged",
  // Merge on green could not merge it because main moved on while it was
  // built (another card merged first): it goes back to To do, to be built
  // again on the newest main.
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
] as const;
export type Note = (typeof NOTES)[number];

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

// Why a card pauses: Claude's usage limit, GitHub's hourly limit and a
// full disk stop every card, GitHub too slow to answer only its own.
export const PAUSE_REASONS = [
  "usage-limit",
  "github-slow",
  "github-limit",
  "claude-unreachable",
  // Too little room on the disk to make a copy or install packages.
  "disk-full",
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

// What a review-ready note says was not proven, written in its comment:
// <!-- software-factory:not-proven <JSON list, URI-encoded> -->
// (not-proven.ts).
const NOT_PROVEN = /<!-- software-factory:not-proven (\S+) -->/;

export function notProvenMark(lines: readonly string[]): string {
  return `<!-- software-factory:not-proven ${encodeURIComponent(JSON.stringify(lines))} -->`;
}

export function notProvenOf(body: string): string[] {
  const read = readMark(NOT_PROVEN, body);
  return Array.isArray(read)
    ? read.filter((one): one is string => typeof one === "string")
    : [];
}

// The feature check's proof list, written in the same note:
// <!-- software-factory:proof <JSON, URI-encoded> --> (not-proven.ts).
// Each promise of the card with the check's verdict and its screenshots.
export type ProofPromise = {
  promise: string;
  verdict: "proven" | "not-proven";
  why: string;
  // What a person would look at, in a few words of the product's own (the
  // check's "Look at" line), and how to try it in one or two steps ("Try
  // it"); empty when the check wrote none.
  short: string;
  tryIt: string;
  screenshots: { name: string; url: string }[];
};
export type Proof = { promises: ProofPromise[] };

// One thing a card in Review was not seen to do: what (the short line, else
// the promise), why in a few words, and how to try it.
export type NotSeenItem = { what: string; why: string; tryIt: string };

// What the board card says: how many were not seen, of how many promises
// (null when there is no proof list to count in), the first one's words, and
// the card's answer (null for a card with no feature check).
export type NotSeenSummary = {
  count: number;
  of: number | null;
  line: string;
  answer: ReviewAnswer | null;
};

// What a card in Review should do next, as the feature check said it and the
// factory corrected it (review-answer.ts), written in the same note:
// <!-- software-factory:answer <JSON, URI-encoded> -->.
export const ANSWER_KINDS = [
  "ready",
  "safe",
  "try-first",
  "check-again",
  "broken",
] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];

// `say`: one or two plain sentences, what is wrong or was not seen and what
// could happen if it is merged anyway (empty: the page words it from the
// card's counts). `tryReal`: for "check-again", what the check is to try for
// real. `tried`: the owner said they tried it and it works.
export type ReviewAnswer = {
  kind: AnswerKind;
  say: string;
  tryReal: string;
  tried: boolean;
};

const ANSWER = /<!-- software-factory:answer (\S+) -->/;

export function answerMark(answer: ReviewAnswer): string {
  return `<!-- software-factory:answer ${encodeURIComponent(JSON.stringify(answer))} -->`;
}

export function answerOfNote(body: string): ReviewAnswer | null {
  const read = readMark(ANSWER, body) as Partial<ReviewAnswer> | null;
  const kind = (ANSWER_KINDS as readonly unknown[]).find(
    (one) => one === read?.kind,
  ) as AnswerKind | undefined;
  if (!read || !kind) return null;
  return {
    kind,
    say: typeof read.say === "string" ? read.say : "",
    tryReal: typeof read.tryReal === "string" ? read.tryReal : "",
    tried: read.tried === true,
  };
}

const PROOF_MARK = /<!-- software-factory:proof (\S+) -->/;

export function proofMark(proof: Proof): string {
  return `<!-- software-factory:proof ${encodeURIComponent(JSON.stringify(proof))} -->`;
}

export function proofOfNote(body: string): Proof | null {
  const read = readMark(PROOF_MARK, body);
  if (typeof read !== "object" || read === null) return null;
  const promises = (read as { promises?: unknown }).promises;
  if (!Array.isArray(promises)) return null;
  const kept = promises.flatMap((one): ProofPromise[] => {
    const p = one as Partial<ProofPromise> | null;
    if (!p || typeof p.promise !== "string") return [];
    const shots = Array.isArray(p.screenshots) ? p.screenshots : [];
    return [
      {
        promise: p.promise,
        verdict: p.verdict === "proven" ? "proven" : "not-proven",
        why: typeof p.why === "string" ? p.why : "",
        short: typeof p.short === "string" ? p.short : "",
        tryIt: typeof p.tryIt === "string" ? p.tryIt : "",
        screenshots: shots.flatMap((s: unknown) => {
          const shot = s as { name?: unknown; url?: unknown } | null;
          return typeof shot?.url === "string"
            ? [
                {
                  name: typeof shot.name === "string" ? shot.name : "",
                  url: shot.url,
                },
              ]
            : [];
        }),
      },
    ];
  });
  return kept.length > 0 ? { promises: kept } : null;
}

// What a hidden mark holds (its JSON, URI-encoded); nothing when it is
// missing or damaged.
function readMark(mark: RegExp, body: string): unknown {
  const found = mark.exec(body)?.[1];
  try {
    return found ? JSON.parse(decodeURIComponent(found)) : null;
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
    };
  } catch {
    return null;
  }
}

export function isFactory(body: string): boolean {
  return readNote(body) !== null;
}

export function stripMarker(body: string): string {
  const match = MARKER.exec(body);
  const text = match ? body.slice(0, match.index).trimEnd() : body;
  return withoutAsk(
    text
      .replace(UNTIL, "")
      .replace(REASON, "")
      .replace(HELD_IN, "")
      .replace(NOT_PROVEN, "")
      .replace(PROOF_MARK, "")
      .replace(ANSWER, ""),
  ).trimEnd();
}

// The answer and its last line's status ("STATUS: done"); no status when
// the last line is not one.
export function readStatusLine(output: string): {
  text: string;
  status: string | null;
} {
  const lines = output.trimEnd().split(/\r?\n/);
  const last = (lines.at(-1) ?? "").trim().replaceAll("*", "");
  const prefix = "status:";
  if (!last.toLowerCase().startsWith(prefix))
    return { text: output.trim(), status: null };
  const status = last.slice(prefix.length).trim().toLowerCase();
  if (!/^[a-z-]+$/.test(status)) return { text: output.trim(), status: null };
  return { text: lines.slice(0, -1).join("\n").trim(), status };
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
