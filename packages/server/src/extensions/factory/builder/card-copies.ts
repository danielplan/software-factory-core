// The builder's working copies: one folder per card (`card-7`), made from the
// card's branch when its build starts and never switched to another card. One
// factory has the card (claims.ts), so nobody else works in it. Each time
// the build stops, what is not on the branch where the code lives is saved
// there (saved-work.ts). Once the card leaves building, its folder goes when
// nothing in it can be lost, and the claim with it; a stuck card keeps it.
// What is beside the folder goes with it (card-folders.ts), its data only
// once the card is merged or closed. An idle folder gives its packages back.

import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { run, type Workspace } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import type { Signed } from "./card-refs.ts";
import { Claims } from "./claims.ts";
import {
  branchIn,
  cardCopyName,
  confirmed,
  emptyIdleFolder,
  isBusy,
  keepsFolder,
  type ListedCard,
  removeCardFolder,
  removeMainCheck,
} from "./card-folders.ts";
import { bringMemory } from "../../../memory/bring.ts";
import { clearFinished } from "./finished-cards.ts";
import { folderBusyPause } from "./folder-busy.ts";
import { cardClaim, claimed, claimsIn } from "./job-claims.ts";
import { holdsOwnWork, SavedWork } from "./saved-work.ts";
import type { BuildCopy } from "./turn.ts";

// A card's folder, and the ones an older Kobble switched from card to card.
const CARD = /^card-(\d+)$/;
const SLOT = /^(build|chat)(-\d+)?$/;
const BUSY = "a program runs in it";
const NEWER = "it holds work, and other work is saved for its card already";
// How often idle folders are looked at.
const EMPTY_EVERY_MS = 60 * 60_000;

type Options = {
  project: string;
  // The folder the copies are in.
  copies: string;
  by: () => Signed;
  copyOf: (name: string) => Promise<Workspace>;
  say?: (line: string) => void;
  // Whether a card the board no longer lists is closed; unknown when not
  // given, and then nothing of it goes.
  closed?: (number: number) => Promise<boolean>;
  now?: () => number;
  // The folders programs run in; read from the computer when not given.
  inUse?: () => Promise<string[]>;
};

export class CardCopies {
  private readonly claims: Claims;
  private readonly saved: SavedWork;
  private readonly options: Options;
  // What was left as it is, said once each.
  private readonly told = new Set<string>();
  // The cards the owner put back in To do: let go of there too.
  private readonly putBack = new Set<number>();
  // Nothing here to let go of, as last looked: no need to ask the code host.
  private nothingHere = false;
  private emptied = Number.NEGATIVE_INFINITY;

  constructor(options: Options) {
    this.options = options;
    this.claims = new Claims(options.project, options.by);
    this.saved = new SavedWork(options.project, options.by);
  }

  // Takes the card for this factory: null when it has it, else the computer
  // that has. `building`: it is in progress already.
  async take(number: number, building: boolean): Promise<string | null> {
    this.mineAgain(number);
    return await this.claims.take(number, building);
  }

  // Build here, whoever had it (claims.ts).
  async takeOver(number: number): Promise<boolean> {
    this.mineAgain(number);
    return await this.claims.takeOver(number);
  }

  // Back to To do: whichever factory takes the card next has it. This one
  // lets go with the next reading of the board, once its work is saved.
  letGo(number: number): void {
    this.nothingHere = false;
    this.putBack.add(number);
  }

  private mineAgain(number: number): void {
    this.nothingHere = false;
    this.putBack.delete(number);
  }

  // The computer that took the card over from this factory, if any.
  async takenBy(number: number): Promise<string | null> {
    return await this.claims.takenBy(number);
  }

  // The card's own copy.
  async build(number: number): Promise<BuildCopy> {
    const copy = await this.options.copyOf(cardCopyName(number));
    // On the card's branch, with the work saved for it put back.
    const prepare = async (branch: string) => {
      const carriedOn = (await branchIn(copy.path)) === branch;
      await this.fromSlot(branch, number);
      if (!carriedOn && existsSync(join(copy.path, ".git")))
        await this.saved.startOver(copy, number);
      await copy.prepareSharedBranch(branch);
      await this.saved.restore(copy, number, carriedOn);
    };
    return {
      path: copy.path,
      // Saved work counts: it is put back first, so what is not on the
      // branch yet is seen as not on main.
      workOnMain: async (branch) => {
        await prepare(branch);
        return await copy.workOnMain(branch);
      },
      heldElsewhere: (branch) => copy.heldElsewhere(branch),
      busyFolder: (branch) => this.busySlot(branch),
      // The newest memory comes with main.
      bringInMain: async () => {
        const clashes = await copy.bringInMain();
        if (clashes.length === 0)
          await bringMemory(copy.path);
        return clashes;
      },
      clashing: () => copy.clashing(),
      abortMerge: () => copy.abortMerge(),
      prepareSharedBranch: prepare,
    };
  }

  // The card's work an older Kobble left in one of its folders: saved, and
  // that folder gone, before the card's own takes the branch. The card stops
  // when it cannot be, rather than leave the work behind; it only waits while
  // a program runs there.
  private async fromSlot(branch: string, number: number): Promise<void> {
    for (const slot of this.folders(SLOT)) {
      if ((await branchIn(this.at(slot))) !== branch) continue;
      const why = await this.retire(slot, number);
      if (why === BUSY) throw folderBusyPause(this.at(slot), new Date());
      if (why !== null)
        throw new Error(
          `The work on this card is in \`${this.at(slot)}\` and could not be moved to the card's own folder: ${why}.`,
        );
    }
  }

  // The folder of an older Kobble on the branch in which a program runs.
  private async busySlot(branch: string): Promise<string | null> {
    for (const path of this.folders(SLOT).map(this.at))
      if ((await branchIn(path)) === branch && (await isBusy(path)))
        return path;
    return null;
  }

  // The card's build stopped: what its copy holds is saved, unless another
  // factory took the card over meanwhile (then only this folder has it).
  async save(number: number): Promise<void> {
    const name = cardCopyName(number);
    if (!existsSync(this.at(name))) return;
    if ((await this.claims.takenBy(number)) !== null) return;
    if (!(await this.saved.save(await this.options.copyOf(name), number)))
      throw new Error(`${this.at(name)} stays as it is: ${NEWER}.`);
  }

  // After each reading of the board: the cards that left building, and those
  // another factory has now, are let go of here; their folders go when
  // nothing in them can be lost. Never one a job is on, nor a stuck card's. A
  // card in To do stays this factory's while it waits its turn (Build here),
  // unless the owner put it back (letGo).
  async settle(
    cards: readonly ListedCard[],
    running: ReadonlySet<number>,
  ): Promise<void> {
    await this.clearFinished(cards, running);
    await this.emptyIdle(running);
    if (this.nothingHere) return;
    const { mine, others } = await this.claims.all();
    const openIn = (stage: ListedCard["stage"]) =>
      new Set(
        cards
          .filter((card) => card.stage === stage && !card.closed)
          .map((card) => card.number),
      );
    const building = openIn("doing");
    const inLine = openIn("todo");
    const waits = (number: number) =>
      inLine.has(number) && !this.putBack.has(number);
    // A job on this computer, another Kobble's too, keeps folder and claim.
    const atWork = (number: number) =>
      running.has(number) || this.worksHere(number);
    const left = (number: number) =>
      !atWork(number) && (!building.has(number) || others.has(number));
    // A card whose work could not be saved stays this factory's.
    const unsaved = new Set<number>();
    const stuck = new Set(
      cards.filter((card) => keepsFolder(card)).map((card) => card.number),
    );
    for (const name of this.folders(CARD)) {
      const number = Number(CARD.exec(name)?.[1]);
      if (
        left(number) &&
        !stuck.has(number) &&
        !(await this.retired(name, number, true))
      )
        unsaved.add(number);
    }
    await this.retireSlots(running);
    for (const number of mine)
      if (left(number) && !unsaved.has(number) && !waits(number))
        await this.claims.release(number);
    this.nothingHere =
      mine.size === 0 &&
      this.folders(CARD).length + this.folders(SLOT).length === 0;
  }

  // The cards merged or closed (finished-cards.ts).
  async clearFinished(
    cards: readonly ListedCard[],
    running: ReadonlySet<number>,
  ): Promise<void> {
    const { project, copies, closed } = this.options;
    await clearFinished(
      {
        project,
        copies,
        ...(closed ? { closed } : {}),
        busy: (number) => running.has(number) || this.worksHere(number),
        retire: async (number) => {
          await this.retired(cardCopyName(number), number, false);
        },
        saved: this.saved,
        tell: (line) => {
          this.tell(line);
        },
      },
      cards,
    );
  }

  // Idle folders give their installed packages and build output back.
  async emptyIdle(running: ReadonlySet<number>): Promise<void> {
    const now = (this.options.now ?? Date.now)();
    if (now - this.emptied < EMPTY_EVERY_MS) return;
    this.emptied = now;
    for (const name of this.folders(CARD)) {
      const number = Number(CARD.exec(name)?.[1]);
      if (running.has(number) || this.worksHere(number)) continue;
      const { now: clock, inUse } = this.options;
      const went = await emptyIdleFolder(this.at(name), {
        ...(clock ? { now: clock } : {}),
        ...(inUse ? { inUse } : {}),
      }).catch(() => false);
      if (went)
        this.say(
          `Emptied ${this.at(name)}: nobody used it for a day, so its installed packages and build went.`,
        );
    }
  }

  private worksHere(number: number): boolean {
    return claimed(join(claimsIn(this.options.copies), cardClaim(number)));
  }

  // Whether the folder went; what stopped it is said once.
  private async retired(
    name: string,
    number: number | null,
    keepData: boolean,
  ) {
    try {
      const why = await this.retire(name, number, keepData);
      if (why === null) return true;
      this.tell(`Left ${this.at(name)} as it is: ${why}.`);
    } catch (error) {
      this.tell(`Could not take ${this.at(name)} away: ${String(error)}`);
    }
    return false;
  }

  // The folder goes once all it holds is where the code lives; why it stays
  // when that cannot be.
  private async retire(
    name: string,
    number: number | null,
    keepData = true,
  ): Promise<string | null> {
    const path = this.at(name);
    if ((await branchIn(path)) === null) return "it is no copy git knows";
    // An older Kobble may still be at work there, or a person's terminal.
    if (SLOT.test(name) && (await isBusy(path))) return BUSY;
    const copy = await this.options.copyOf(name);
    // What the code host has now, not what it had: else nothing goes.
    await confirmed(path);
    if (await holdsOwnWork(copy)) {
      if (number === null) return "it holds work on no card's branch";
      if ((await this.claims.takenBy(number)) !== null)
        return "it holds work, and another factory has its card";
      if (!(await this.saved.save(copy, number))) return NEWER;
    }
    const { project } = this.options;
    if (CARD.test(name)) {
      await removeCardFolder(project, path, { keepData });
      return null;
    }
    await run("git", ["-C", project, "worktree", "remove", "--force", path]);
    // What a Kobble started in the copy kept beside it.
    rmSync(`${path}-home`, { recursive: true, force: true });
    await removeMainCheck(project, path);
    return null;
  }

  // The folders of an older Kobble: their card's work is saved, then
  // they go. One with work on no card's branch stays for a person, and so
  // does one a program still runs in.
  private async retireSlots(running: ReadonlySet<number>): Promise<void> {
    for (const name of this.folders(SLOT)) {
      const path = this.at(name);
      const branch = await branchIn(path);
      const number = Number(/^factory\/issue-(\d+)$/.exec(branch ?? "")?.[1]);
      if (branch === null || running.has(number) || this.worksHere(number))
        continue;
      const card = branch === branchOf(number) ? number : null;
      await this.retired(name, card, true);
    }
  }

  private tell(line: string): void {
    if (this.told.has(line)) return;
    this.told.add(line);
    this.say(line);
  }

  private say(line: string): void {
    (this.options.say ?? ((said) => process.stdout.write(`${said}\n`)))(line);
  }

  private readonly at = (name: string) => join(this.options.copies, name);

  private folders(kind: RegExp): string[] {
    const { copies } = this.options;
    return existsSync(copies)
      ? readdirSync(copies).filter((name) => kind.test(name))
      : [];
  }
}
