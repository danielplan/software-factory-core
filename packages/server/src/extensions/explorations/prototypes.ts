// An exploration's prototypes, frames of versions (versions.ts), each
// version the real product with one option or change in it, on its own
// branch `proto/X-<n>-<key>` in its own copy of the code: built by Doodle in
// its own turn (the `prototype` tool makes the copy and says where it is;
// the factory commits and checks what was built once the turn is over), run
// with the project's prototype command (Open, one at a time, through
// prototype mode), and used by a persona (Test). With a made-up world, the
// start command is told where the exploration's world answers
// (FACTORY_WORLD_URL). Each version is pushed to origin once made, so a
// teammate opens it too; when it cannot be, the board says so.

import { AddressWatch } from "../../prototypes/address-watch.ts";
import type { Claude, Exploration, KobbleStore } from "@software-factory/core";

import {
  ideaCopyFolders,
  removeIdeaCopies,
  versionCopy,
} from "../../prototypes/copies.ts";
import { endStrays } from "../../prototypes/strays.ts";
import { versionWorkspace } from "../../prototypes/workspace.ts";
import { upkeepOf as copyUpkeepOf } from "./copy-upkeep.ts";
import { PrototypeMode, type VersionRun } from "../../prototypes/mode.ts";
import type { Photograph } from "../../kobble/usage-pictures.ts";
import { Refused } from "../../refused.ts";
import { keepAllOf } from "./keeping.ts";
import { StartUp } from "./starting-up.ts";
import { copyOfVersion } from "./version-copy.ts";
import type { Kept, StartAsked, Started, Variant } from "./makers.ts";
import { addressWhenUp, beingMadeIn, released, stopRuns } from "./looks.ts";
import { NOBODY_TOLD, type Told } from "./made.ts";
import { type Building, pickUpCutOff, finishTurn } from "./finishing.ts";
import { demoOf, keepScreenFor } from "./building.ts";
import { type VariantWay } from "./deeper.ts";
import { markedIn, prototypeOf } from "./versions.ts";
import { startPlan } from "./start-plan.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { addressOf } from "./address.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { notBusy } from "./workable.ts";
import { currentOf } from "./history.ts";
import { VersionKeeping } from "./version-keeping.ts";
import { runsWithPhones } from "./variant-phones.ts";
import { PhoneLinks } from "./phone-links.ts";
import { keepScreen } from "./prototype-screen.ts";
import { upkeepOf } from "./prototype-upkeep.ts";
import { type DataHeld, dataHeldBy } from "./moment-data.ts";
import { StatesHeld } from "./states-held.ts";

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
  // How long the app has to answer (the tests give their own).
  addressWithinMs?: number;
  // Whether an address answers with a page, for the states (the tests give
  // their own).
  opensWithAPage?: (address: string) => Promise<boolean>;
  // The made-up data a moment is opened with (the tests give their own).
  dataHeld?: DataHeld;
};

export class ExplorationPrototypes {
  readonly mode: PrototypeMode;
  // Copies nobody needs any more are taken away (copy-upkeep.ts).
  readonly copyUpkeep: ReturnType<typeof copyUpkeepOf>;
  private readonly options: PrototypesOptions;
  private worldUrl = "";
  // The phones that follow the board, one link per prototype.
  readonly phones: PhoneLinks;
  private readonly startUp: StartUp;
  // Each running address asked for its page: a frame never stays grey.
  private readonly watch: AddressWatch;
  // Its versions: kept, chosen between, gone back to.
  private readonly versions: VersionKeeping;
  // The states the factory opens before a prototype is called ready.
  readonly states: StatesHeld;
  // What Doodle builds now, by exploration/key, until its turn is over.
  private readonly building = new Map<string, Building>();
  // What is being committed and checked once a turn is over, by exploration:
  // Doodle's next turn starts on a prototype only after it.
  private readonly finishing = new Map<string, Promise<unknown>>();

  constructor(options: PrototypesOptions) {
    this.options = options;
    this.phones = new PhoneLinks(options.onChange);
    this.mode = new PrototypeMode({
      project: options.project,
      root: options.root,
      onChange: options.onChange,
      copyOf: (exploration, key) =>
        copyOfVersion(options, this.worldUrl, exploration, key),
      beforeStart: (...on) => this.versions.catchUp.beforeStart(...on),
    });
    this.copyUpkeep = copyUpkeepOf(options, this.mode);
    this.watch = new AddressWatch(this.mode);
    this.watch.begin();
    const upkeep = upkeepOf(options.cards);
    this.startUp = new StartUp({ ...options, mode: this.mode, upkeep });
    this.states = new StatesHeld({
      root: options.root,
      store: options.store,
      mode: this.mode,
      data: options.dataHeld ?? dataHeldBy(options.worlds, this.mode),
      ...(options.photograph ? { photograph: options.photograph } : {}),
      ...(options.opensWithAPage ? { opens: options.opensWithAPage } : {}),
    });
    this.versions = new VersionKeeping({
      ...options,
      mode: this.mode,
      heard: (exploration, line) => this.told.heard?.(exploration, line),
    });
  }

  // Where the server answers the made-up worlds (the exploration's id is
  // added).
  serveAt(base: string): void {
    this.phones.serveAt(base);
    this.worldUrl = `${base}/kobble/world`;
  }

  // How each prototype runs; one the factory closed on while it was being
  // built says so.
  runs(exploration: string): VersionRun[] {
    const board = this.options.store().board(exploration);
    return runsWithPhones(board, exploration, this.mode, this.phones);
  }

  // Start: a new prototype (of a choice's options, all of them when none
  // are named, as the variants of one prototype in its one copy of the code;
  // or of one way without a choice), or work on one that is there again.
  // It goes on the board at once, joined to the choice by an arrow; the copy
  // is made, the app starts in it, and Doodle builds in it in its turn.
  async start(exploration: Exploration, asked: StartAsked): Promise<Started> {
    await this.finishing.get(exploration.id);
    const store = this.options.store();
    const { key, change, fresh } = startPlan(
      { store, project: this.options.project },
      exploration,
      asked,
      (one) => {
        this.workable(exploration.id, one, true);
      },
    );
    const { opens, states } = asked;
    if (opens || states)
      this.mark(exploration.id, key, {
        ...(opens ? { opens } : {}),
        ...(states ? { states } : {}),
      });
    return await this.begin(exploration, key, change, fresh);
  }

  // Another way: a variant added (version-keeping.ts), to build in the
  // prototype's copy beside the others.
  async variant(
    exploration: Exploration,
    key: string,
    way: VariantWay,
  ): Promise<Variant> {
    await this.finishing.get(exploration.id);
    this.workable(exploration.id, key, true);
    const added = this.versions.another(exploration, key, way);
    const started = await this.begin(
      exploration,
      key,
      `Add variant ${added.key} (“${way.name}”): ${way.difference}`,
      false,
    );
    return { key: added.key, folder: started.folder };
  }

  // Keep a variant as the baseline, by Doodle: the board's part (below),
  // then the copy to take the other variants' code out of.
  async keep(
    exploration: Exploration,
    key: string,
    keep: string,
  ): Promise<Kept> {
    await this.finishing.get(exploration.id);
    this.workable(exploration.id, key, true);
    const gone = this.choose(exploration, key, keep, "kobold");
    const started = await this.begin(
      exploration,
      key,
      `Keep variant ${keep.toUpperCase()} as the baseline`,
      false,
    );
    return { gone, folder: started.folder };
  }

  // A variant kept as the baseline on the board: the others are chosen
  // against (a note in the prototype's history, the usage log). By a person
  // or the factory the code of the others stays until Doodle's next build;
  // the letters of the variants that go.
  choose(
    exploration: Exploration,
    key: string,
    keep: string,
    by: "person" | "kobold" | "factory",
  ): string[] {
    return this.versions.keep(exploration, key, keep, by);
  }

  // Go back to an earlier version: its code again as a new version on top
  // (nothing later is lost), when nothing builds or tests the prototype.
  async goBack(
    exploration: Exploration,
    key: string,
    commit: string,
  ): Promise<void> {
    await this.finishing.get(exploration.id);
    this.workable(exploration.id, key, false);
    const asked = this.versions.asked(exploration.id, key, commit);
    await this.versions.goingBack(exploration.id, key, asked);
  }

  private workable(exploration: string, key: string, mine: boolean): void {
    notBusy(this.options, this.mode, [exploration, key], {
      building: mine && this.building.has(`${exploration}/${key}`),
    });
  }

  // The copy made and the app running in it, the prototype marked as built
  // now, and where it is: for Doodle to build in.
  private async begin(
    exploration: Exploration,
    key: string,
    change: string | undefined,
    fresh: boolean,
  ): Promise<Started> {
    const { project, store } = this.options;
    const made = prototypeOf(store().board(exploration.id), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    const at = `${exploration.id}/${key}`;
    const copy = versionCopy(project, exploration.id, key, made.branch);
    if (!this.building.has(at)) {
      this.copyUpkeep.due();
      const on = currentOf(made)?.version.commit ?? undefined;
      this.building.set(at, {
        ...(change ? { change } : {}),
        ...(on ? { on } : {}),
      });
      this.mode.set(exploration.id, key, {
        making: true,
        activity: "Doodle builds",
        doing: "start",
        steps: [],
        problem: null,
      });
      this.mark(exploration.id, key, { making: true });
      this.told.started?.(exploration.id, key, change);
    }
    await versionWorkspace(project, copy);
    keepScreenFor(this.options, exploration, made, change);
    void this.open(exploration.id, key).catch(() => undefined);
    const address = await addressWhenUp(
      this.mode,
      [exploration.id, key],
      made,
      this.options.addressWithinMs,
    );
    return {
      key,
      folder: copy.folder,
      branch: copy.branch,
      address,
      fresh,
      ...demoOf(this.options.root),
    };
  }

  // Doodle's turn is over (answered, stopped or failed): what it built is
  // committed, shared and checked, and the prototype is free again. What
  // was made stays when the turn was stopped or failed.
  finish(
    exploration: Exploration,
    turn: { said: string; problem: string | null },
  ): Promise<string[]> {
    const done = finishTurn(this.finishOn(), this.building, exploration, turn);
    this.finishing.set(exploration.id, done);
    return done;
  }

  // The builds a closed factory cut off are finished. At start.
  pickUpCutOff(): void {
    pickUpCutOff(this.options.store, this.building, (exploration, turn) =>
      this.finish(exploration, turn),
    );
  }

  private finishOn() {
    return {
      ...this.options,
      mode: this.mode,
      versions: this.versions,
      states: this.states,
      told: this.told,
      mark: (id: string, key: string, now: { making?: boolean }) => {
        this.mark(id, key, now);
      },
    };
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

  // Start over: it stops and starts again with its data made again from the
  // demo (the project's reset command); nothing else of it changes.
  async startOver(exploration: string, key: string): Promise<VersionRun> {
    return this.mode.startOver(exploration, key);
  }

  // Where it runs, started and waited for (for a persona test).
  async address(exploration: string, key: string, persona?: string) {
    await this.open(exploration, key, persona);
    await this.startUp.pending();
    const board = this.options.store().board(exploration);
    return addressOf(this.mode, exploration, key, prototypeOf(board, key));
  }

  // A prototype taken off the board: refused while Doodle builds it, else
  // what runs of it stops. Its branch stays.
  release(exploration: string, key: string): void {
    released(this.mode, exploration, key);
  }

  // A hand-off keeps everything first: each copy's changes committed and
  // pushed to its branch; refused, saying why, when one cannot be.
  async keepAll(exploration: string): Promise<void> {
    await this.finishing.get(exploration);
    await keepAllOf(this.options, exploration);
  }

  // Handed off or dropped: its prototypes stop and their copies go (not one
  // whose work could not be saved on its branch); the branches stay. Answers
  // with the copies kept, each with why.
  async removeAll(exploration: string): Promise<string[]> {
    await stopRuns(this.mode, (run) => run.idea === exploration);
    // What a start left running that nothing tracks.
    for (const folder of ideaCopyFolders(this.options.project, exploration))
      endStrays(folder, undefined);
    const kept = await removeIdeaCopies(this.options.project, exploration);
    return kept.map((one) => `${one.path} (${one.why})`);
  }

  close(): void {
    this.watch.end();
    this.phones.close();
    this.mode.close();
  }

  // Who is told when Doodle starts on a prototype, when it is built and
  // when it could not be (the Expert's moments, the plan's steps).
  private told: Told = NOBODY_TOLD;

  whenDone(told: Told): void {
    this.told = told;
  }

  // What each prototype Doodle builds does now, for Doodle's next turn.
  beingMade(exploration: string): string[] {
    return beingMadeIn(this.mode.view(exploration));
  }

  // Kept with the prototype: being built, or done.
  private mark(
    exploration: string,
    key: string,
    now: { making?: boolean; opens?: string; states?: string[] },
  ): void {
    const store = this.options.store();
    const marked = markedIn(store.board(exploration), key, now);
    if (marked) store.saveBoard(exploration, marked);
  }
}
