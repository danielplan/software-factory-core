// The status sign on a card in Building: what its builder is doing, from
// the card's thread alone, so every factory that reads the board shows the
// same. The thread says whether the card is held, paused, waits for the
// owner or is stuck; while it is building, the step comes from this
// factory's own run when the card is built here, and from the builder's
// status comment (build-status.ts) when it is built on another computer. A
// card built elsewhere with no sign of life for NO_SIGN_AFTER_MS shows "No
// sign": its computer may be off or gone.

import type { BuildSign, StartedOn } from "../../../build-sign-view.ts";
import {
  type BuildStatus,
  NO_SIGN_AFTER_MS,
  statusOf,
} from "./build-status.ts";
import { builderOf, claimingStart } from "./claim.ts";
import {
  type BoardCard,
  GAVE_UP,
  lastNote,
  OWNING_NOTES,
  ownerSpokeAfter,
  waitingPause,
} from "./decide.ts";
import { heldNow } from "./holds.ts";
import type { Card } from "../../../cards/cards.ts";
import { type Note, readNote } from "./protocol.ts";

// What this factory's own job on the card is doing now.
export type LocalStep = {
  step: string | null;
  session: { n: number; of: number } | null;
  since: string;
};

const STOPPED: readonly Note[] = [...GAVE_UP, "by-hand"];
const WAITING: readonly Note[] = ["question", "blocked"];

type Seen = Omit<BuildSign, "state">;
type Start = { author: string; at: string } | undefined;

export function signOf(
  card: BoardCard,
  tools: { me?: string; now: Date; local?: LocalStep | null },
): BuildSign | null {
  if (card.stage !== "doing" || card.closed) return null;
  const start = claimingStart(card.thread);
  const { status, base } = claimedBy(card, start, tools.me);
  return (
    waitingSign(card, base, tools.now) ??
    (base.here
      ? builtHere(base, start, tools.local ?? null)
      : builtElsewhere(base, start, status, tools.now))
  );
}

// Who has the card by its start: the status its builder last wrote, and what
// every sign says of it. A start that names no factory is an older
// factory's, taken as this one's.
function claimedBy(
  card: BoardCard,
  start: (Start & { body: string }) | undefined,
  me: string | undefined,
): { status: BuildStatus | null; base: Seen } {
  const claim = start ? builderOf(start.body) : null;
  const status = statusOf(card.statuses ?? [], claim);
  const here = claim === null || claim === me;
  return { status, base: baseOf(here, start, status) };
}

// What every sign says: where it is built and its last sign of life.
function baseOf(here: boolean, start: Start, status: BuildStatus | null): Seen {
  return {
    step: null,
    session: null,
    until: null,
    reason: null,
    here,
    computer: here ? null : status?.computer || null,
    account: here ? null : (start?.author ?? null),
    since: null,
    last: status?.last ?? start?.at ?? null,
  };
}

// Built on this computer: the step is this factory's own job's.
function builtHere(
  base: Seen,
  start: Start,
  local: LocalStep | null,
): BuildSign {
  return {
    ...base,
    state: "building",
    step: local?.step ?? null,
    session: local?.session ?? null,
    since: local?.since ?? start?.at ?? null,
  };
}

// Built on another computer: the step is what its builder said last, and
// without a sign of life for NO_SIGN_AFTER_MS there is no sign.
function builtElsewhere(
  base: Seen,
  start: Start,
  status: BuildStatus | null,
  now: Date,
): BuildSign {
  const seen = base.last ? new Date(base.last).getTime() : Number.NaN;
  if (Number.isNaN(seen) || now.getTime() - seen > NO_SIGN_AFTER_MS)
    return { ...base, state: "no-sign", since: base.last };
  return {
    ...base,
    state: "building",
    step: status?.step ?? null,
    session: status?.session ?? null,
    since: status?.since ?? start?.at ?? null,
  };
}

// A card that is held, paused, waits for the owner or is stuck: said by its
// thread, whoever builds it.
function waitingSign(card: BoardCard, base: Seen, now: Date): BuildSign | null {
  const lastOf = (note: Note) =>
    card.thread.findLast((m) => readNote(m.body) === note);
  const sign = (state: BuildSign["state"], note: Note | null): BuildSign => ({
    ...base,
    state,
    since: (note && lastOf(note)?.at) || null,
  });
  if (heldNow(card)) return sign("held", "held");
  const pause = waitingPause(card.thread, now);
  if (pause)
    return {
      ...sign("paused", "paused"),
      until: pause.until.toISOString(),
      reason: pause.reason,
    };
  const last = lastNote(card.thread, OWNING_NOTES);
  if (last && !ownerSpokeAfter(card.thread, OWNING_NOTES)) {
    if (WAITING.includes(last)) return sign("asks", last);
    if (STOPPED.includes(last)) return sign("stuck", last);
  }
  return card.stuck ? sign("stuck", null) : null;
}

// Where the card was last started: the claim of the last round it was taken
// in, also after it moved back to To do; null for a card never started.
function lastStartOf(
  card: BoardCard,
  me: string | undefined,
): StartedOn | null {
  const last = card.thread.findLastIndex((m) => readNote(m.body) === "started");
  const start = claimingStart(card.thread.slice(0, last + 1));
  if (!start) return null;
  const { here, computer, account } = claimedBy(card, start, me).base;
  return { here, computer, account };
}

// The cards in In progress as last read, and the sign each shows: this
// factory's own jobs tell what is done here (`local`).
export class BuildSigns {
  private building: BoardCard[] = [];

  // The cards of To do and In progress as last read, by number, for where
  // each was last started. A card moved back while nothing reads To do (both
  // lanes off) keeps what its last reading in In progress said.
  private readonly seen = new Map<number, BoardCard>();

  note(board: BoardCard[]): void {
    this.building = board.filter((card) => card.stage === "doing");
    for (const card of board)
      if (card.stage === "todo" || card.stage === "doing")
        this.seen.set(card.number, card);
  }

  private startedOn(number: number, me: string | undefined): StartedOn | null {
    const card = this.seen.get(number);
    return card ? lastStartOf(card, me) : null;
  }

  // Both lanes are off, so the board is not worked: the cards in In
  // progress are still read, to show what is built on other computers.
  async watch(
    listed: Card[],
    read: (cards: Card[]) => Promise<BoardCard[]>,
  ): Promise<void> {
    this.note(await read(listed.filter((card) => card.stage === "doing")));
  }

  // What each card shows, by number: its sign, and where it was last started.
  reader(
    tools: {
      builder?: string;
      local?: (number: number) => LocalStep | null;
    },
    now: Date,
  ): (number: number) => {
    sign: BuildSign | null;
    startedOn: StartedOn | null;
  } {
    const signs = new Map(
      this.building.flatMap((card) => {
        const sign = signOf(card, {
          ...(tools.builder === undefined ? {} : { me: tools.builder }),
          now,
          local: tools.local?.(card.number) ?? null,
        });
        return sign ? [[card.number, sign] as const] : [];
      }),
    );
    return (number) => ({
      sign: signs.get(number) ?? null,
      startedOn: this.startedOn(number, tools.builder),
    });
  }
}
