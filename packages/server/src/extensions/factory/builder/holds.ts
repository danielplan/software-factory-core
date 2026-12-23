// The owner's Pause on a card that is building. The builder stops at the
// next safe point: before its next step, or by ending the agent's session
// now, after which the turn commits what it left (turn.ts); a check the
// runner is on is never cut short. The card's copy and its branch stay as
// they are, its job ends (so it no longer counts toward Cards at once), and
// it waits in In progress with a "held" note saying where it stopped, until
// the owner's word on it (Resume) or To do (Back to To do), like a card
// paused by Claude's usage limit.

import { branchOf } from "../../../cards/cards.ts";
import { readNote } from "./protocol.ts";

// The owner's words that carry on, and that put the card in line again:
// asks that change nothing in the card (decide.ts onlyCatchesUp).
export const RESUME_ASK = "Resume: carry on from where you stopped.";
export const CARRY_ON_ASK = "Carry on now: try again at once.";
export const BACK_ASK =
  "Back to To do: build it again from its branch when its turn comes.";

// The job stopped at the owner's Pause; `at` is the step it stopped at.
export class Held extends Error {
  readonly at: string | null;
  constructor(at: string | null = null) {
    super("Paused by the owner.");
    this.at = at;
  }
}

// What the card says once it stopped.
export function heldText(number: number, at: string | null): string {
  const where = at ? ` at **${at}**` : "";
  return `Paused${where}, as you asked. What was done so far is saved, for its branch \`${branchOf(number)}\`. **Resume** carries on from there; **Back to To do** puts it in line again.`;
}

// The cards the owner paused, and how to end the session each is in.
export class Holds {
  private readonly building = new Set<number>();
  private readonly asked = new Set<number>();
  private readonly stops = new Map<number, () => unknown>();
  // The step each card is on.
  private readonly steps = new Map<number, string>();

  // A job starts on the card, or ends (what was asked goes with it).
  begin(number: number): void {
    this.building.add(number);
  }

  end(number: number): void {
    this.building.delete(number);
    this.asked.delete(number);
    this.stops.delete(number);
    this.steps.delete(number);
  }

  // The cards a job is on here.
  all(): number[] {
    return [...this.building];
  }

  // The card goes on to its next step; paused, it stops before it.
  step(number: number, name: string): void {
    if (this.asked.has(number)) throw new Held(name);
    this.steps.set(number, name);
  }

  // Pause asked: true when a job is on the card here, which stops at its
  // next safe point (the session it is in ends now).
  ask(number: number): boolean {
    if (!this.building.has(number)) return false;
    this.asked.add(number);
    this.stops.get(number)?.();
    return true;
  }

  // An agent's turn on the card, which the Pause ends early (stop); then
  // the job stops after it, at the step it was on.
  async turn<T>(
    number: number,
    stop: () => unknown,
    turn: () => Promise<T>,
  ): Promise<T> {
    this.stops.set(number, stop);
    if (this.asked.has(number)) stop();
    let answer: T;
    try {
      answer = await turn();
    } finally {
      this.stops.delete(number);
    }
    if (this.asked.has(number)) throw new Held(this.steps.get(number) ?? null);
    return answer;
  }
}

// The card waits on the owner's Pause: the factory's last note is "held",
// it is still in In progress, and the owner said nothing since.
export function heldNow(card: {
  stage: string | null;
  thread: readonly { body: string }[];
}): boolean {
  if (card.stage !== "doing") return false;
  const at = card.thread.findLastIndex((m) => readNote(m.body) !== null);
  const last = card.thread[at];
  if (!last || readNote(last.body) !== "held") return false;
  return !card.thread.slice(at + 1).some((m) => readNote(m.body) === null);
}
