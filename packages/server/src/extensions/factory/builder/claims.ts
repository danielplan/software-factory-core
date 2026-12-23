// Who builds a card, across every computer that works the same board: a git
// ref where the code lives (card-refs.ts), on a small commit naming the
// factory and its computer. Making it is one step in git, so of two
// factories that take a card at the same moment exactly one gets it, with
// nothing to wait for. It goes once the card leaves building; Build here
// moves it to this factory. The "started" comment (claim.ts) only tells
// people, and the board's signs, who that is.

import { CardRefs, type RefSays, type Signed, signed } from "./card-refs.ts";

// A factory moves a card on to In progress seconds after it claimed it. A
// card still (or again) in To do with a claim older than this was left by a
// factory that is gone, and the next one takes it.
const LEFT_AFTER_MS = 10 * 60_000;

export class Claims {
  private readonly refs: CardRefs;
  private readonly by: () => Signed;
  private readonly now: () => number;

  constructor(project: string, by: () => Signed, now = Date.now) {
    this.refs = new CardRefs(project, "claims");
    this.by = by;
    this.now = now;
  }

  // Takes the card, or keeps it when this factory has it: null when it is
  // this factory's now, else the computer that has it.
  async take(number: number, building: boolean): Promise<string | null> {
    const held = await this.holder(number);
    if (held && this.isMine(held)) {
      // Told anew, so it is not taken for one that was left.
      if (building) return null;
    } else if (held && (building || !this.wasLeft(held))) return held.computer;
    if (await this.put(number, held?.sha ?? null)) return null;
    return (await this.holder(number))?.computer ?? "another computer";
  }

  // Build here: the card is this factory's from now on, whoever had it.
  // False when it changed hands at that very moment.
  async takeOver(number: number): Promise<boolean> {
    return await this.put(number, await this.refs.at(number));
  }

  // The computer that has the card, when it is not this factory.
  async takenBy(number: number): Promise<string | null> {
    const held = await this.holder(number);
    return held && !this.isMine(held) ? held.computer : null;
  }

  // Lets go of the card, when this factory has it.
  async release(number: number): Promise<void> {
    const held = await this.holder(number);
    if (held && this.isMine(held)) await this.refs.move(number, held.sha, null);
  }

  // The cards this factory has, and the ones others have.
  async all(): Promise<{ mine: Set<number>; others: Set<number> }> {
    const [mine, others] = [new Set<number>(), new Set<number>()];
    for (const [number, sha] of await this.refs.list())
      (this.isMine(await this.refs.says(sha)) ? mine : others).add(number);
    return { mine, others };
  }

  private async holder(number: number): Promise<RefSays | null> {
    const sha = await this.refs.at(number);
    return sha === null ? null : await this.refs.says(sha);
  }

  private async put(number: number, from: string | null): Promise<boolean> {
    const title = `Kobble builds card #${String(number)}`;
    const note = await this.refs.note(signed(title, this.by()));
    return await this.refs.move(number, from, note);
  }

  private readonly isMine = (held: RefSays) =>
    held.builder === this.by().builder;

  private readonly wasLeft = (held: RefSays) =>
    this.now() - held.at.getTime() > LEFT_AFTER_MS;
}
