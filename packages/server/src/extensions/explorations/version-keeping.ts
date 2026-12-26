// What a running app's versions keep, beside its making (prototypes.ts):
// each version Doodle made, with a picture once it runs, and going back to an
// earlier version, in its copy, with the app started again on it. A version
// gone back to is in the usage log too.

import type { KobbleStore } from "@software-factory/core";

import { logged } from "../../kobble/logged-store.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { Photograph } from "../../kobble/usage-pictures.ts";
import { withThing } from "./board-things.ts";
import { goBackTo } from "./going-back.ts";
import { samePictures, seeVersion } from "./version-pictures.ts";
import {
  asAt,
  fromCurrent,
  goBackAsked,
  goBackIn,
  madeVersion,
  versionAt,
  withVersion,
} from "./history.ts";
import { Refused } from "../../refused.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { MainCatchUp } from "./main-catch-up.ts";
import { prototypeOf } from "./versions.ts";

type KeepingOptions = {
  project: string;
  root: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  onChange: () => void;
  photograph?: Photograph;
  testing?: () => TestsPlug | null;
  // Doodle hears a line (the newest main could not be brought in).
  heard: (exploration: string, line: string) => void;
};

export class VersionKeeping {
  private readonly options: KeepingOptions;
  // The newest main brought in before it starts (main-catch-up.ts).
  readonly catchUp: MainCatchUp;

  constructor(options: KeepingOptions) {
    this.options = options;
    this.catchUp = new MainCatchUp(options);
  }

  // A version Doodle built: kept in the history, and once it runs, each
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

  // What keeps the version Doodle builds, once it is built.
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

  // What going back to a version asks.
  asked(exploration: string, key: string, commit: string): string {
    const made = prototypeOf(this.options.store().board(exploration), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    const { version, number } = versionAt(made, commit);
    return goBackAsked(number ?? 0, version.commit ?? commit);
  }

  // Going back: the prototype is busy meanwhile, so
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
        by: "person",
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
