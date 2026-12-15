// Keeps each exploration's made-up world (core's kobble/world.ts) in its
// folder (world.json, through the store), so it survives a restart: started
// from the first situation the first time it is asked for (or from a
// persona's, when a persona's test or prototype starts it), changed by the
// prototypes (world-route.ts) and by the kobold's world tools
// (world-tools.ts), and started again on request. The prototypes ask for
// it again every few seconds, so every tab and device sees each change.

import {
  changeWorld,
  findProducts,
  type KobbleStore,
  type SituationName,
  Situations,
  startWorld,
  type World,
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

  constructor(options: Options) {
    this.options = options;
    this.situations = new Situations(() => findProducts(options.root).products);
  }

  // Whether any product has a made-up world to share.
  offered(): boolean {
    return this.situations.first() !== null;
  }

  names(): SituationName[] {
    return this.situations.names();
  }

  // How the product changes with a situation: "own" when the project names
  // situations for its prototype's own demo (`prototype.situations`: each
  // prototype starts again through its reset command), "world" when a
  // product has a world folder (the exploration's shared made-up world),
  // none when it uses none: then there is nothing to switch, and the board
  // shows no switch. The project's own situations come first: a team that
  // names them says the prototype reads them.
  kind(): "own" | "world" | null {
    if (ownSituations(this.options.root).length > 0) return "own";
    return this.offered() ? "world" : null;
  }

  // The made-up data a prototype can show, in one click: the situations by
  // name and the one it shows now (for "own", the first: each prototype
  // keeps its own, on its run). None while the product uses none.
  situationsOf(id: string): {
    kind: "own" | "world" | null;
    names: { key: string; name: string; about: string }[];
    current: string | null;
  } {
    const kind = this.kind();
    if (kind === "own") {
      const names = ownSituations(this.options.root).map(({ key, name }) => ({
        key,
        name,
        about: "",
      }));
      return { kind, names, current: names[0]?.key ?? null };
    }
    if (kind === null) return { kind, names: [], current: null };
    const names = this.names();
    const current = this.options.store().world(id)?.situation;
    return { kind, names, current: current ?? names[0]?.key ?? null };
  }

  // The world now; the first situation's the first time.
  world(id: string): World {
    const saved = this.options.store().world(id);
    if (saved) return saved;
    const first = this.situations.first();
    if (!first)
      throw new WorldRefused(
        "No product has a made-up world yet: a product names its folder of situations as its “world” in product.json.",
        "missing",
      );
    return this.start(id, first);
  }

  // Starts the world again from a situation. The version keeps counting up
  // (never back to 1), so a prototype that only polls the world always sees
  // that it changed, even when it starts again in the situation it was in.
  start(id: string, key: string): World {
    const situation = this.situations.get(key);
    const now = this.options.now?.() ?? new Date();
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
    if (named && this.offered()) this.start(id, named);
  }

  // Changes made on the version seen (none: whatever it is now).
  change(id: string, seen: number | null, changes: WorldChange[]): World {
    const changed = changeWorld(this.world(id), seen, changes);
    return this.options.store().saveWorld(id, changed);
  }
}
