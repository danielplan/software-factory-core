// An exploration's prototypes, frames of versions (versions.ts), each
// version the real product with one option or change in it, on its own
// branch `proto/X-<n>-<key>` in its own copy of the code: made by the kobold
// with the explore skill, run with the project's prototype command (Open,
// one at a time, through prototype mode), and used by a persona (Test). With
// a made-up world, the start command is told where the exploration's world
// answers (FACTORY_WORLD_URL). Each version is pushed to origin once made,
// so a teammate opens it too; when it cannot be, the board says so.

import type {
  Board,
  Claude,
  Exploration,
  KobbleStore,
} from "@software-factory/core";

import { removeIdeaCopies } from "../../prototypes/copies.ts";
import { upkeepOf as copyUpkeepOf } from "./copy-upkeep.ts";
import { PrototypeMode, type VersionRun } from "../../prototypes/mode.ts";
import type { Photograph } from "../../kobble/usage-pictures.ts";
import { Refused } from "../../refused.ts";
import { MakerDesk } from "./maker-desk.ts";
import { BuildLine } from "./build-line.ts";
import { StartUp } from "./starting-up.ts";
import { copyOfVersion } from "./version-copy.ts";
import { makeOne } from "./making.ts";
import { withOwnBranch } from "./own-branch.ts";
import type { MakerTools } from "./maker-tools.ts";
import type { MakeAsked, Started } from "./makers.ts";
import {
  beingMadeIn,
  lookNow,
  notWhileMade,
  released,
  runsAt,
  stopRuns,
} from "./looks.ts";
import { NOBODY_TOLD, type Told } from "./made.ts";
import { type BuildOn, startBuild } from "./build-start.ts";

import { prototypeOf, markedIn } from "./versions.ts";
import { plannedFrom } from "./one-way.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { cutOffAsks } from "./cut-off.ts";
import { type ChangeAsked, keepChangeAsked } from "./change-asked.ts";
import { addressOf } from "./address.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { TestHolds } from "./test-wait.ts";
import { currentOf } from "./history.ts";
import { VersionKeeping } from "./version-keeping.ts";
import { catchUpIn } from "./main-catch-up.ts";
import { runsWithPhones } from "./variant-phones.ts";
import { PhoneLinks } from "./phone-links.ts";
import { keepScreen } from "./prototype-screen.ts";
import { upkeepOf } from "./prototype-upkeep.ts";

// How a change asked for starts: now (a new run) or waits, next in line
// (for the run after the one at work on the same prototype, for another
// prototype of the exploration being built, or for a persona's test to
// end).
export type ChangeStart = "now" | "waits" | "inLine" | "afterTest";

type PrototypesOptions = {
  // How a made prototype is photographed (Playwright, unless a test says).
  photograph?: Photograph;
  // The board's cards: for what keeps the prototype setup from working.
  cards?: NonNullable<Parameters<typeof upkeepOf>[0]>;
  project: string;
  root: string;
  claude: Claude;
  store: () => KobbleStore;
  worlds: ExplorationWorlds;
  onChange: () => void;
  // Testing's tests: a prototype being tested is not changed under them.
  testing?: () => TestsPlug | null;
};

export class ExplorationPrototypes {
  readonly mode: PrototypeMode;
  // Copies nobody needs any more are taken away (copy-upkeep.ts).
  readonly copyUpkeep: ReturnType<typeof copyUpkeepOf>;
  // Where the makers' own tools are served.
  readonly desk = new MakerDesk();
  // One prototype built at a time in each exploration (build-line.ts).
  private readonly line = new BuildLine();
  private readonly options: PrototypesOptions;
  private worldUrl = "";
  // The phones that follow the board, one link per prototype.
  readonly phones: PhoneLinks;
  private readonly startUp: StartUp;
  // Where each maker starts, as the kobold who asked for it read the code
  // (taken by the maker it was given to).
  private readonly starts = new Map<string, string>();
  // What waits for a persona's test of the prototype to end.
  private readonly holds: TestHolds;
  // Its versions: kept, chosen between, gone back to.
  private readonly versions: VersionKeeping;

  constructor(options: PrototypesOptions) {
    this.options = options;
    this.phones = new PhoneLinks(options.onChange);
    this.holds = new TestHolds({
      ...options,
      start: (...asked) => this.startChange(...asked),
    });
    this.mode = new PrototypeMode({
      project: options.project,
      root: options.root,
      onChange: options.onChange,
      copyOf: (exploration, key) =>
        copyOfVersion(options, this.worldUrl, exploration, key),
      beforeStart: (...on) => this.versions.catchUp.beforeStart(...on),
    });
    this.copyUpkeep = copyUpkeepOf(options, this.mode);
    const upkeep = upkeepOf(options.cards);
    this.startUp = new StartUp({ ...options, mode: this.mode, upkeep });
    this.versions = new VersionKeeping({
      ...options,
      mode: this.mode,
      run: (...asked) => this.run(...asked),
      heard: (exploration, line) => this.told.heard?.(exploration, line),
    });
  }

  // Where the server answers the made-up worlds (the exploration's id is
  // added).
  serveAt(base: string): void {
    this.phones.serveAt(base);
    this.worldUrl = `${base}/kobble/world`;
    this.desk.serveAt(`${base}/kobble/explorations/maker`);
  }

  // How each prototype runs; one the factory closed on while it was being
  // made says so.
  runs(exploration: string): VersionRun[] {
    const board = this.options.store().board(exploration);
    return runsWithPhones(board, exploration, this.mode, this.phones);
  }

  // Make: a choice's options (all of them when none are named) as the
  // variants of one prototype, made at once in its one copy of the code.
  // It goes on the board at once, joined to the choice by an arrow, and the
  // kobold makes it in the background; when the choice has one already,
  // the options not made yet are added to it (after a test of it, too).
  // One way without a choice is a prototype of that way alone.
  make(
    exploration: Exploration,
    from: MakeAsked[0],
    keys: string[],
    opens?: string,
    start?: string,
  ): Started & { board: Board } {
    const store = this.options.store();
    const planned = plannedFrom(store.board(exploration.id), exploration.id, {
      from,
      keys,
      ...(opens ? { opens } : {}),
    });
    if (planned.change)
      notWhileMade(this.mode.runOf(exploration.id, planned.key));
    const saved = store.saveBoard(
      exploration.id,
      planned.change
        ? planned.board
        : withOwnBranch(this.options.project, planned.board, planned.key),
    );
    if (start?.trim())
      this.starts.set(`${exploration.id}/${planned.key}`, start.trim());
    const begun = planned.change
      ? this.run(exploration, planned.key, planned.change)
      : this.begin(exploration, saved, planned.key);
    return { board: saved, key: planned.key, start: begun };
  }

  // Another way: a variant added (version-keeping.ts).
  another(...asked: Parameters<VersionKeeping["another"]>) {
    return this.versions.another(...asked);
  }

  // Dig deeper, or keep a variant as the baseline (version-keeping.ts).
  deeper(...asked: Parameters<VersionKeeping["deeper"]>) {
    return this.versions.deeper(...asked);
  }

  // Go back to an earlier version: its code again as a new version on top
  // (nothing later is lost), once the kobold's build and a persona's test
  // are done with the prototype, in line like a change.
  goBack(exploration: Exploration, key: string, commit: string): ChangeStart {
    const asked = this.versions.asked(exploration.id, key, commit);
    return this.run(exploration, key, asked);
  }

  // A build of the prototype: now, or in line behind the one being built
  // in the exploration (build-start.ts).
  private begin(
    exploration: Exploration,
    board: Board,
    key: string,
    change?: string,
    resumed = false,
  ): "now" | "inLine" {
    this.copyUpkeep.due();
    const on: BuildOn = {
      mode: this.mode,
      line: this.line,
      told: this.told,
      board: () => this.options.store().board(exploration.id),
      mark: (now) => {
        this.mark(exploration.id, key, now);
      },
      making: (given) => this.making(exploration, given, key, change, resumed),
    };
    return startBuild(on, [exploration.id, key], board, change);
  }

  // Open: this prototype runs, beside the others kept running (keeper.ts
  // stops the one used longest ago when too many would); for a persona, in
  // the world of its situation.
  async open(
    exploration: string,
    key: string,
    persona?: string,
  ): Promise<VersionRun> {
    this.options.worlds.startFor(exploration, persona);
    this.copyUpkeep.due();
    void keepScreen(this.options, exploration, key, "unknown");
    return this.startUp.open(exploration, key);
  }

  // Where it runs, started and waited for (for a persona test).
  async address(exploration: string, key: string, persona?: string) {
    await this.open(exploration, key, persona);
    await this.startUp.pending();
    const board = this.options.store().board(exploration);
    return addressOf(this.mode, exploration, key, prototypeOf(board, key));
  }

  // A prototype taken off the board: refused while its maker is on it, else
  // what runs of it stops. Its branch stays.
  release(exploration: string, key: string): void {
    released(this.mode, exploration, key);
  }

  // Handed off or dropped: its prototypes stop and their copies go; the
  // branches stay (the builder builds from the agreed one).
  async removeAll(exploration: string): Promise<void> {
    this.line.drop(exploration);
    await stopRuns(this.mode, (run) => run.idea === exploration);
    removeIdeaCopies(this.options.project, exploration);
  }

  close(): void {
    this.phones.close();
    this.holds.close();
    this.mode.close();
  }

  // Who is told when the kobold starts building a prototype, of a change
  // that waits for it, when it is made and when it could not be (the
  // conversation, where the kobold says so).
  private told: Told = NOBODY_TOLD;

  whenDone(told: Told): void {
    this.told = told;
  }

  // What each prototype of an exploration being made does now, for the
  // kobold who talks with the team.
  beingMade(exploration: string): string[] {
    return beingMadeIn(this.mode.view(exploration));
  }

  // Whether a change waits for the kobold's build in the exploration (next
  // in line).
  changesWaiting(exploration: string): boolean {
    return this.desk.anyWaiting(exploration);
  }

  // The maker's own tool: it looks at the prototype it makes.
  makerTools(exploration: string, key: string): MakerTools {
    const made = prototypeOf(this.options.store().board(exploration), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    return this.desk.tools(exploration, key, (want) =>
      lookNow({ ...this.options, mode: this.mode }, exploration, made, want),
    );
  }

  // Kept with the prototype: being made, or done (and the page the maker
  // said the change is on).
  private mark(
    exploration: string,
    key: string,
    now: { making?: boolean; opens?: string; states?: string[] },
  ): void {
    const store = this.options.store();
    const marked = markedIn(store.board(exploration), key, now);
    if (marked) store.saveBoard(exploration, marked);
  }

  // Change: the kobold changes a prototype as asked, in its copy, a new
  // commit on its branch; it keeps running, and its page reloads as the
  // kobold changes it.
  // One variant's change marks it worked on (worked-variants.ts).
  change(exploration: Exploration, key: string, ...asked: ChangeAsked) {
    const store = this.options.store();
    const words = keepChangeAsked(store, exploration.id, key, ...asked);
    return this.run(exploration, key, words);
  }

  // A maker run on a prototype already there (a change, a variant added,
  // digging deeper): after a persona's test of it (test-wait.ts).
  private run(exploration: Exploration, key: string, request: string) {
    if (this.holds.held(exploration, key, request)) return "afterTest";
    return this.startChange(exploration, key, request);
  }

  private startChange(
    exploration: Exploration,
    key: string,
    request: string,
  ): ChangeStart {
    // Asked while the kobold builds it: next in line, it starts by itself
    // once that build is done (never two runs on the same copy at once).
    if (this.mode.runOf(exploration.id, key).making) {
      this.desk.wait(exploration.id, key, request);
      if (!catchUpIn(request)) this.told.queued?.(exploration.id, key, request);
      return "waits";
    }
    const own = this.versions.ownTurn(exploration.id, key, request);
    if (own) {
      void own
        .catch(() => undefined)
        .then(() => {
          this.nextInLine(exploration, key);
        });
      return "now";
    }
    const board = this.options.store().board(exploration.id);
    return this.begin(exploration, board, key, request);
  }

  // What waited for the prototype, once it is free: a change to build, or
  // going back.
  private nextInLine(exploration: Exploration, key: string): void {
    const next = this.desk.waiting(exploration.id, key);
    if (next) this.startChange(exploration, key, next);
  }

  // Every maker the factory closed on, picked up again (cut-off.ts), and
  // what waited for a persona's test then (test-wait.ts).
  pickUpCutOff(): void {
    const making = (id: string, key: string) => this.mode.runOf(id, key).making;
    for (const one of cutOffAsks(this.options, making))
      this.begin(one.exploration, one.board, one.key, one.change, true);
    // What waited for a persona's test: in the order asked.
    this.holds.pickUp();
  }

  private async making(
    exploration: Exploration,
    given: Board,
    key: string,
    change?: string,
    resumed = false,
  ): Promise<void> {
    // A change is made on the current version.
    const board = given;
    const made = prototypeOf(board, key);
    if (!made) return;
    const on = currentOf(made)?.version.commit ?? undefined;
    const start = this.starts.get(`${exploration.id}/${key}`);
    this.starts.delete(`${exploration.id}/${key}`);
    await makeOne({
      ...this.options,
      mode: this.mode,
      desk: this.desk,
      ...this.told,
      exploration,
      board,
      made,
      change,
      resumed,
      start,
      setUp: () => this.startUp.setUp(exploration.id, key),
      mark: (now) => {
        this.mark(exploration.id, key, now);
      },
      runs: () =>
        runsAt({
          mode: this.mode,
          exploration: exploration.id,
          made:
            prototypeOf(this.options.store().board(exploration.id), key) ??
            made,
        }),
      versioned: this.versions.whenMade(exploration.id, key, { change, on }),
    });
    this.nextInLine(exploration, key);
  }
}
