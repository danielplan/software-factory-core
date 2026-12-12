// The status a builder keeps on a card it builds, so every computer that
// reads the board sees what it is doing: one comment on the card, edited in
// place (never a new one per step): a readable line and, hidden in it, the
// step, the session, the computer's name and the last sign of life. It is
// not one of the factory's notes (protocol.ts): the thread's rules never
// see it (snapshot.ts takes it out), and only its builder's own copy of it
// is read for the card.

export type BuildStatus = {
  // The factory that wrote it (claim.ts): the card shows the status of the
  // factory that took it.
  builder: string;
  computer: string;
  // The step it is in (its name), and the session of a long step.
  step: string | null;
  session: { n: number; of: number } | null;
  // Since when it is in this step, and its last sign of life.
  since: string;
  last: string;
};

const MARK = "<!-- software-factory:status ";
const END = " -->";

// How long a card built elsewhere may go without a sign before it shows
// "No sign", and how often a builder gives one while it works.
export const SIGN_EVERY_MS = 10 * 60_000;
export const NO_SIGN_AFTER_MS = 30 * 60_000;

const hhmm = (iso: string) => `${iso.slice(11, 16)} UTC`;

export function stepWords(
  status: Pick<BuildStatus, "step" | "session">,
): string {
  if (!status.step) return "";
  const session = status.session
    ? ` ${String(status.session.n)}/${String(status.session.of)}`
    : "";
  return `${status.step}${session}`;
}

// The comment: a line people can read on GitHub, and the status behind it.
// `>` is escaped, so nothing in a name can close the hidden part early.
export function statusComment(status: BuildStatus): string {
  const where = `Building on ${status.computer}`;
  const step = stepWords(status);
  const doing = step ? `${where}: ${step}` : where;
  const line = `${doing}, since ${hhmm(status.since)} (last sign ${hhmm(status.last)}).`;
  const json = JSON.stringify(status).replaceAll(">", "\\u003e");
  return `${line}\n\n${MARK}${json}${END}`;
}

const isText = (value: unknown): value is string =>
  typeof value === "string" && value !== "";

// The status a comment carries; none when it is not a status comment.
export function readStatus(body: string): BuildStatus | null {
  const at = body.lastIndexOf(MARK);
  if (at === -1 || !body.trimEnd().endsWith(END.trim())) return null;
  const json = body.slice(at + MARK.length).trimEnd();
  try {
    const read = JSON.parse(json.slice(0, -END.trim().length).trim()) as {
      [key in keyof BuildStatus]?: unknown;
    };
    if (!isText(read.builder) || !isText(read.since) || !isText(read.last))
      return null;
    const session = read.session as { n?: unknown; of?: unknown } | null;
    return {
      builder: read.builder,
      computer: typeof read.computer === "string" ? read.computer : "",
      step: isText(read.step) ? read.step : null,
      session:
        session &&
        typeof session.n === "number" &&
        typeof session.of === "number"
          ? { n: session.n, of: session.of }
          : null,
      since: read.since,
      last: read.last,
    };
  } catch {
    return null;
  }
}

export const isStatusComment = (body: string): boolean =>
  readStatus(body) !== null;

// A card's comments without the builders' status comments: what is said
// on the card, for the owner's page and for the rules of the thread.
export const withoutStatus = <M extends { body: string }>(
  comments: readonly M[],
): M[] => comments.filter((one) => !isStatusComment(one.body));

// The status of the factory that took the card: its own, the newest of its
// comments (it keeps one, edited; an older one is from before).
export function statusOf(
  statuses: readonly BuildStatus[],
  builder: string | null,
): BuildStatus | null {
  const mine = statuses.filter(
    (one) => builder === null || one.builder === builder,
  );
  return mine.toSorted((a, b) => a.last.localeCompare(b.last)).at(-1) ?? null;
}
