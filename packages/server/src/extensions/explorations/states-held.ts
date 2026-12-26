// A prototype with states is not ready until the factory has opened every
// one (state-check.ts): when its turn is over, and whenever Doodle asks with
// the `check` action. What the factory finds wrong goes back to Doodle as its
// next turn, twice at most; after that the prototype says on its card what is
// not right and nobody is told it is ready.

import { join } from "node:path";

import {
  addToGitignore,
  IGNORED_LOOKS,
  type KobbleStore,
} from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import {
  playwrightPhotograph,
  type Photograph,
} from "../../kobble/usage-pictures.ts";
import type { Opened } from "./made.ts";
import type { DataHeld } from "./moment-data.ts";
import { Refused } from "../../refused.ts";
import {
  checkStates,
  statesReport,
  type StatesChecked,
} from "./state-check.ts";
import { picturesFolder, SIZES } from "./version-pictures.ts";
import { prototypeOf } from "./versions.ts";

// How many times Doodle is sent back for the same prototype.
export const MOST_ROUNDS = 2;

type HeldOn = {
  root: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  // The made-up data a moment is opened with.
  data: DataHeld;
  photograph?: Photograph;
  // Whether an address answers with a page (the tests give their own).
  opens?: (address: string) => Promise<boolean>;
};

export class StatesHeld {
  private readonly on: HeldOn;
  // How many times Doodle was sent back, by exploration.
  private readonly rounds = new Map<string, number>();
  // What Doodle is to hear next, and the prototypes that wait to be looked
  // at again whether or not their code changes, by exploration.
  private readonly waiting = new Map<string, string[]>();
  private readonly again = new Map<string, Set<string>>();

  constructor(on: HeldOn) {
    this.on = on;
  }

  // The data the prototype shows now: what a moment set now is made with.
  dataNow(exploration: string, key: string): string | null {
    return this.on.data.now(exploration, key);
  }

  // Every state of the prototype opened and photographed; none when it has
  // no states, or does not run.
  async opened(
    exploration: string,
    key: string,
  ): Promise<StatesChecked | null> {
    const { mode, store, root } = this.on;
    const made = prototypeOf(store().board(exploration), key);
    const moments = made?.moments ?? [];
    if (!made || !mode.runOf(exploration, key).url) return null;
    if (moments.length === 0) return made.kind === "card" ? noAddress() : null;
    // The pictures are this computer's, not the repository's.
    addToGitignore(root, IGNORED_LOOKS);
    const { data } = this.on;
    return await checkStates({
      // Read when it is opened: a prototype with its own demo starts again
      // when its data is brought to another.
      get url() {
        return mode.runOf(exploration, key).url ?? "";
      },
      size: SIZES[made.screen ?? "desktop"],
      folder: join(picturesFolder(root, exploration), "..", "states", key),
      moments,
      bring: (to) => data.bring(exploration, key, to),
      photograph: this.on.photograph ?? playwrightPhotograph,
      ...(this.on.opens ? { opens: this.on.opens } : {}),
    });
  }

  // Doodle asks: what the factory saw, as words. Refused when there is
  // nothing to open.
  async look(exploration: string, key: string): Promise<string> {
    const made = prototypeOf(this.on.store().board(exploration), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    if (!made.moments?.length)
      throw new Refused(
        "The card lists no address yet: give them first (run_app, addresses).",
      );
    if (!this.on.mode.runOf(exploration, key).url)
      throw new Refused(
        `It does not run now: start it (run_app, start) and check again.`,
      );
    const checked = await this.opened(exploration, key);
    return checked ? statesReport(checked) : "Nothing to open.";
  }

  // The factory looked at the prototype's states, at the end of a turn:
  // whether it is ready. When it is not, Doodle is sent back with what is
  // wrong (for the next turn), up to MOST_ROUNDS times; then it says on the
  // prototype what is not right.
  verdict(
    exploration: string,
    key: string,
    checked: StatesChecked | null,
  ): Opened {
    if (!checked || checked.problems.length === 0) {
      this.settled(exploration, key);
      return { ready: true };
    }
    const rounds = this.rounds.get(exploration) ?? 0;
    const text = statesReport(checked);
    if (rounds >= MOST_ROUNDS) {
      this.settled(exploration, key);
      return {
        ready: false,
        problem: `Its addresses are not right: ${checked.problems.join(" ")}`,
      };
    }
    this.rounds.set(exploration, rounds + 1);
    this.waiting.set(exploration, [
      ...(this.waiting.get(exploration) ?? []),
      `The card with the copy ${key}:\n${text}`,
    ]);
    this.again.set(
      exploration,
      (this.again.get(exploration) ?? new Set()).add(key),
    );
    return { ready: false };
  }

  private settled(exploration: string, key: string): void {
    this.again.get(exploration)?.delete(key);
    if ((this.again.get(exploration)?.size ?? 0) === 0)
      this.rounds.delete(exploration);
  }

  // The prototypes sent back, which are looked at again when the turn is
  // over, changed or not.
  pending(exploration: string): string[] {
    return [...(this.again.get(exploration) ?? [])];
  }

  // What Doodle is to hear now, once; none when the factory found nothing
  // wrong.
  take(exploration: string): string[] {
    const lines = this.waiting.get(exploration) ?? [];
    this.waiting.delete(exploration);
    return lines;
  }

  // A turn the team stopped: nobody is sent back.
  forget(exploration: string): void {
    this.waiting.delete(exploration);
    this.again.delete(exploration);
    this.rounds.delete(exploration);
  }
}

// A card is ready only when every address on it opened and works: one that
// lists none has nothing that was opened.
function noAddress(): StatesChecked {
  return {
    pictures: [],
    problems: [
      "The card lists no address yet: give every address it can open, each with a plain name (run_app, addresses).",
    ],
  };
}

// What Doodle hears when the factory found its states wrong.
export function sentBack(lines: string[]): string {
  return [
    "(The factory opened every address of the card before calling it ready, and it is not:",
    "",
    ...lines,
    "",
    "Fix it now, and answer in a line or two for the team. Do not say it is ready until every address opens.)",
  ].join("\n");
}
