// Keeps each exploration's made-up world (core's kobble/world.ts) in its
// folder (world.json, through the store), so it survives a restart: started
// from the first situation the first time it is asked for (or from a
// persona's, when a persona's test or prototype starts it), changed by the
// prototypes (world-route.ts) and by the kobold's world tools
// (world-tools.ts), and started again on request. The prototypes ask for
// it again every few seconds, so every tab and device sees each change.
//
// Every exploration has a world. A product that names situations (its
// `world` folder) starts from them; any other product's world is made by the
// kobold from the product's own data and the factory's general states
// (core's kobble/general-world.ts), kept beside the world (states.json): the
// kobold adds the states it finds while thinking the idea through. The
// states stay in the exploration; the builder never gets them.

import {
  changeWorld,
  findProducts,
  generalStates,
  type KobbleStore,
  readStates,
  saveStates,
  type Situation,
  Situations,
  startWorld,
  type States,
  type World,
  type WorldBase,
  type WorldChange,
  WorldRefused,
} from "@software-factory/core";

import type { PersonasPlug } from "../../plugs/personas.ts";
import { ownSituations } from "../../prototypes/own-situations.ts";

type Options = {
  // The factory's folder: its products name their worlds.
  root: string;
  store: () => KobbleStore;
  // Personas' plug: a persona's situation; none while it is not installed.
  personas: () => PersonasPlug | null;
  now?: () => Date;
};

export class ExplorationWorlds {
  private readonly options: Options;
  private readonly situations: Situations;
  private readonly switched = new Map<string, number>();
  // The explorations whose world a prototype asked for since the factory
  // started: a prototype that reads it shows its situations.
  private readonly read = new Set<string>();

  constructor(options: Options) {
    this.options = options;
    this.situations = new Situations(() => findProducts(options.root).products);
  }

  // Whether a product names situations of its own (a `world` folder).
  offered(): boolean {
    return this.situations.first() !== null;
  }

  // The situations by name: the product's own first, then the states the
  // kobold made for this exploration.
  names(id: string): { key: string; name: string; about: string }[] {
    const kept = Object.entries(this.kept(id)).map(([key, state]) => ({
      key,
      name: state.name,
      about: state.about,
    }));
    return [...this.situations.names(), ...kept].map(
      ({ key, name, about }) => ({ key, name, about }),
    );
  }

  // How the product changes with a situation: "own" when the project names
  // situations for its prototype's own demo (`prototype.situations`: each
  // prototype starts again through its reset command), "world" for any other
  // product: the exploration's shared made-up world, from the product's own
  // situations or the states the kobold made. The project's own situations
  // come first: a team that names them says the prototype reads them.
  kind(): "own" | "world" {
    return ownSituations(this.options.root).length > 0 ? "own" : "world";
  }

  // A prototype asked for the world: the exploration's prototypes read it,
  // so a switch of the world changes what they show.
  noteRead(id: string): void {
    this.read.add(id);
  }

  // Whether a prototype of the exploration has read the world since the
  // factory started (the ones that run poll it every few seconds).
  reads(id: string): boolean {
    return this.read.has(id);
  }

  // Whether the prototypes are told where the world is.
  shared(): boolean {
    return this.kind() === "world" || this.offered();
  }

  // The made-up data a prototype can show, in one click: the situations by
  // name and the one it shows now (for "own", the first: each prototype
  // keeps its own, on its run).
  situationsOf(id: string): {
    kind: "own" | "world";
    names: { key: string; name: string; about: string }[];
    current: string | null;
    // Whether the world still has no data of the product's own: the kobold
    // has not made it yet.
    blank: boolean;
    // Whether a prototype reads the world (always for "own": it is told the
    // situation).
    reads: boolean;
  } {
    const kind = this.kind();
    if (kind === "own") {
      const names = ownSituations(this.options.root).map(({ key, name }) => ({
        key,
        name,
        about: "",
      }));
      return {
        kind,
        names,
        current: names[0]?.key ?? null,
        blank: false,
        reads: true,
      };
    }
    const names = this.names(id);
    const current = this.options.store().world(id)?.situation;
    return {
      kind,
      names,
      current: current ?? names[0]?.key ?? null,
      blank: !this.offered() && this.noTables(id),
      reads: this.reads(id),
    };
  }

  // The world now; the first situation's the first time, or, when nothing
  // gives one yet, a blank world the kobold fills in.
  world(id: string): World {
    const saved = this.options.store().world(id);
    if (saved) return saved;
    const first = this.situations.first() ?? Object.keys(this.kept(id))[0];
    if (!first)
      throw new WorldRefused("The world has no state yet.", "missing");
    return this.start(id, first);
  }

  // The world made from the product's own data: rows written in its own
  // tables, and the general states it offers (`offer`: empty, first visit,
  // busy, very long values, a failing service, a slow load, an old record;
  // none by default: only the ones the change handles) made from them.
  // Refused for a product with situations of its own: it adds states
  // instead (`addState`).
  makeWorld(id: string, base: WorldBase, offer: string[] = []): World {
    if (this.offered())
      throw new WorldRefused(
        "This product has situations of its own: use add_state for more states.",
      );
    this.keep(id, generalStates(base, this.now(), offer));
    return this.switchTo(id, "everyday");
  }

  // One more state, found while thinking the idea through: its rows in the
  // product's own tables, who is signed in, and whether the service fails or
  // is slow. A state with the same key is replaced.
  addState(
    id: string,
    key: string,
    state: Omit<Situation, "clock">,
    show: boolean,
  ): World | null {
    if (this.isProductKey(key))
      throw new WorldRefused(
        `${key} is a situation of the product: give the state another key.`,
      );
    this.keep(id, {
      ...this.kept(id),
      [key]: { ...state, clock: this.now().toISOString() },
    });
    return show ? this.switchTo(id, key) : null;
  }

  // Takes a state away again (it looked the same as another, or the page
  // does not handle it). The everyday one and a product's own stay.
  dropState(id: string, key: string): void {
    const kept = this.kept(id);
    if (this.isProductKey(key) || key === "everyday" || !(key in kept))
      throw new WorldRefused(
        `${key} is not a state that can be dropped: only the ones you added or made, never everyday.`,
      );
    this.keep(
      id,
      Object.fromEntries(Object.entries(kept).filter(([one]) => one !== key)),
    );
    if (this.options.store().world(id)?.situation === key)
      this.switchTo(id, "everyday");
  }

  // Starts the world again from a situation. The version keeps counting up
  // (never back to 1), so a prototype that only polls the world always sees
  // that it changed, even when it starts again in the situation it was in.
  start(id: string, key: string): World {
    const situation = this.situationFor(id, key);
    const now = this.now();
    const before = this.options.store().world(id)?.version ?? 0;
    return this.options.store().saveWorld(id, {
      ...startWorld(key, situation, now),
      version: before + 1,
    });
  }

  // A situation is picked (by the team, or by Doodle): the world starts again
  // from it, and every open prototype frame on the board is told to load its
  // page again (`switches`), so it never depends on a prototype noticing a
  // version.
  switchTo(id: string, key: string): World {
    const world = this.start(id, key);
    this.switched.set(id, this.switches(id) + 1);
    return world;
  }

  // How many times a situation was switched in this exploration's situation since the
  // factory started: the board loads its frames again when it grows.
  switches(id: string): number {
    return this.switched.get(id) ?? 0;
  }

  // Back to the start of the situation it is in.
  reset(id: string): World {
    return this.start(id, this.world(id).situation);
  }

  // Starts it from the persona's situation, when the persona names one and
  // a product has a world.
  startFor(id: string, persona: string | undefined): void {
    const named = persona
      ? this.options.personas()?.get(persona)?.situation
      : undefined;
    if (named && this.names(id).some((one) => one.key === named))
      this.start(id, named);
  }

  // Changes made on the version seen (none: whatever it is now).
  change(id: string, seen: number | null, changes: WorldChange[]): World {
    const changed = changeWorld(this.world(id), seen, changes);
    return this.options.store().saveWorld(id, changed);
  }

  private isProductKey(key: string): boolean {
    return this.situations.names().some((one) => one.key === key);
  }

  private noTables(id: string): boolean {
    const everyday = this.kept(id).everyday;
    return !everyday || Object.keys(everyday.tables).length === 0;
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  // The states kept for this exploration. A product with no situations of
  // its own gets the blank everyday one the first time it is asked for,
  // until the kobold makes the world from the product's data.
  private kept(id: string): States {
    const kept = readStates(this.options.store(), id);
    if (Object.keys(kept).length > 0 || this.offered()) return kept;
    return saveStates(
      this.options.store(),
      id,
      generalStates({ signed_in: {}, tables: {} }, this.now(), []),
    );
  }

  private keep(id: string, states: States): void {
    saveStates(this.options.store(), id, states);
  }

  private situationFor(id: string, key: string): Situation {
    const kept = this.kept(id)[key];
    if (kept) return kept;
    if (this.isProductKey(key)) return this.situations.get(key);
    const keys = this.names(id).map((one) => one.key);
    throw new WorldRefused(
      `There is no situation ${key}. The situations: ${keys.join(", ") || "none"}.`,
    );
  }
}
