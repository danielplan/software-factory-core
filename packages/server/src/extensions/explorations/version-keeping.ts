// What a prototype's versions keep, beside its making (prototypes.ts): each
// version Tinker made, with a picture of each variant once it runs; each
// variant chosen over the others; and going back to an earlier version, in
// its copy, with the prototype started again on it. A variant chosen and a
// version gone back to are in the usage log too.

import type { Exploration, KobbleStore } from "@software-factory/core";

import { logged } from "../../kobble/logged-store.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { Photograph } from "../../kobble/usage-pictures.ts";
import { withThing } from "./board-things.ts";
import { goBackTo } from "./going-back.ts";
import { samePictures, seeVersion } from "./version-pictures.ts";
import { deeperIn, type Way } from "./deeper.ts";
import { unbusyIn } from "./looks.ts";
import type { Started } from "./makers.ts";
import type { ChangeStart } from "./prototypes.ts";
import {
  asAt,
  choiceNote,
  fromCurrent,
  chosenOn,
  goBackAsked,
  goBackIn,
  madeVersion,
  versionAt,
  withVersion,
} from "./history.ts";
import { Refused } from "../../refused.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { catchUpIn, MainCatchUp } from "./main-catch-up.ts";
import {
  freeVariant,
  type Made,
  prototypeOf,
  withVariant,
} from "./versions.ts";

type KeepingOptions = {
  project: string;
  root: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  onChange: () => void;
  photograph?: Photograph;
  // A maker run on the prototype: now, after the one at work, or after a
  // persona's test of it.
  run: (exploration: Exploration, key: string, request: string) => ChangeStart;
  testing?: () => TestsPlug | null;
  // Doodle hears a line (the newest main could not be brought in).
  heard: (exploration: string, line: string) => void;
};

// Who chose a variant: a person on the board, Doodle on the team's word,
// or the factory, the one the team worked on alone (worked-variants.ts).
export type ChosenBy = "person" | "kobold" | "factory";

export class VersionKeeping {
  private readonly options: KeepingOptions;
  // The newest main brought in before it starts (main-catch-up.ts).
  readonly catchUp: MainCatchUp;

  constructor(options: KeepingOptions) {
    this.options = options;
    this.catchUp = new MainCatchUp(options);
  }

  // A turn in Tinker's line that is not Tinker's: going back, or the
  // newest main brought in; none for a change.
  ownTurn(
    exploration: string,
    key: string,
    request: string,
  ): Promise<unknown> | null {
    if (goBackIn(request)) return this.goingBack(exploration, key, request);
    if (catchUpIn(request)) return this.catchUp.inLine(exploration, key);
    return null;
  }

  // A version Tinker made: kept in the history, and once it runs, each
  // variant photographed in the background.
  private made(
    exploration: string,
    key: string,
    made: {
      commit: string;
      change?: string;
      on?: string;
      said: string;
      runs: boolean;
    },
  ): void {
    const store = this.options.store();
    const board = store.board(exploration);
    const now = prototypeOf(board, key);
    if (!now) return;
    store.saveBoard(
      exploration,
      withVersion(board, key, madeVersion(now, made.commit, made, made.said)),
    );
    void seeVersion(this.options, exploration, key, made);
  }

  // Another way: a variant added to the prototype, made in its copy beside
  // the others; the new variant's letter, and how its making starts.
  another(
    exploration: Exploration,
    key: string,
    way: { name: string; difference: string },
  ): Started {
    const { board, made } = this.free(exploration.id, key);
    const added = withVariant(fromCurrent(made), {
      key: freeVariant(board, made),
      ...way,
    });
    this.options
      .store()
      .saveBoard(exploration.id, withThing(board, added.made));
    const asked = `Add variant ${added.key} (“${way.name}”): ${way.difference}. Keep the other variants as they are.`;
    return { key: added.key, start: this.options.run(exploration, key, asked) };
  }

  // Dig deeper: the kept variant as the base, new variants refining it;
  // without new ones, the kept variant is the new baseline. The others are
  // chosen against, a note in the prototype's history.
  deeper(
    exploration: Exploration,
    key: string,
    keep: string,
    ways: Way[],
    by: ChosenBy = "kobold",
  ) {
    const { board, made } = this.free(exploration.id, key);
    const dug = deeperIn(fromCurrent(made), keep, ways);
    this.options.store().saveBoard(exploration.id, withThing(board, dug.made));
    this.chose(exploration.id, made, dug.made.variant ?? keep, by);
    const start = this.options.run(exploration, key, dug.request);
    return { keys: dug.keys, start };
  }

  // The board and a prototype on it that Tinker is not making now.
  private free(exploration: string, key: string) {
    const board = this.options.store().board(exploration);
    const run = this.options.mode.runOf(exploration, key);
    return { board, made: unbusyIn(board, key, run) };
  }

  // What keeps the version Tinker makes, once it is made.
  // On: the version it is made on.
  whenMade(
    exploration: string,
    key: string,
    made: { change: string | undefined; on: string | undefined },
  ) {
    return (version: { commit: string; said: string; runs: boolean }) => {
      this.made(exploration, key, {
        ...version,
        ...(made.change ? { change: made.change } : {}),
        ...(made.on ? { on: made.on } : {}),
      });
    };
  }

  // A variant chosen over the others: a note in the history, the choice
  // its variants answer marked with it, and a line in the usage log.
  private chose(
    exploration: string,
    made: Made,
    keep: string,
    by: ChosenBy,
  ): void {
    const note = choiceNote(made, keep);
    if (!note) return;
    const store = this.options.store();
    const board = chosenOn(store.board(exploration), made, keep);
    store.saveBoard(exploration, withVersion(board, made.key, note));
    logged(store, exploration, () => [
      {
        event: "variant-chosen",
        key: made.key,
        kept: note.kept,
        over: note.over,
        by,
      },
    ]);
  }

  // What going back to a version waits as in Tinker's line.
  asked(exploration: string, key: string, commit: string): string {
    const made = prototypeOf(this.options.store().board(exploration), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    const { version, number } = versionAt(made, commit);
    return goBackAsked(number ?? 0, version.commit ?? commit);
  }

  // Going back, as Tinker's work: the prototype is busy meanwhile, so
  // nothing else is made on its copy; why not, when it could not.
  async goingBack(exploration: string, key: string, request: string) {
    const { mode } = this.options;
    mode.set(exploration, key, {
      making: true,
      activity: request,
      doing: null,
      steps: [],
      problem: null,
    });
    this.options.onChange();
    let problem: string | null;
    try {
      problem = await this.goBack(exploration, key, goBackIn(request) ?? "");
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
    mode.set(exploration, key, { making: false, activity: null, problem });
    this.options.onChange();
  }

  // Going back to a version: its code again as a new version on top, the
  // board's record of the prototype as it was then, its pictures, and the
  // prototype started again on it when it ran. Why not, when it could not.
  private async goBack(
    exploration: string,
    key: string,
    commit: string,
  ): Promise<string | null> {
    const store = this.options.store();
    const made = prototypeOf(store.board(exploration), key);
    if (!made) return null;
    const { version, number } = versionAt(made, commit);
    const from = version.commit ?? commit;
    const went = await goBackTo({
      project: this.options.project,
      exploration,
      made,
      commit: from,
      words: `Prototype ${key} of ${exploration}: went back to version ${String(number)} (${from.slice(0, 12)})`,
    });
    const pictures = samePictures(
      this.options.root,
      { exploration, key },
      { commit: from, pictures: version.pictures ?? [] },
      went.commit,
    );
    const board = store.board(exploration);
    const now = prototypeOf(board, key) ?? made;
    store.saveBoard(
      exploration,
      withVersion(withThing(board, fromCurrent(asAt(now, version))), key, {
        kind: "back",
        commit: went.commit,
        from,
        what: `Went back to version ${String(number)}`,
        ...(pictures.length > 0 ? { pictures } : {}),
      }),
    );
    logged(store, exploration, () => [
      {
        event: "version-restored",
        key,
        version: number,
        from,
        to: went.commit,
      },
    ]);
    await this.startAgain(exploration, key);
    return went.unshared;
  }

  // Started again on the version gone back to, when it ran.
  private async startAgain(exploration: string, key: string): Promise<void> {
    const { mode } = this.options;
    const run = mode.runOf(exploration, key);
    if (!["running", "starting"].includes(run.state) || !mode.canStart())
      return;
    await mode.stop(exploration, key);
    mode.start(exploration, key).catch(() => undefined);
  }
}
