// The hub keeps the disk from filling up: it tidies the copies of every
// project this computer's Kobble knows, also while that project's factory is
// closed (a factory tidies only while it runs). The projects are those on
// the hub's list and those whose factory ran on this computer (the folders a
// factory notes, known-folders.ts).
//
// What it does for a project is what the factory itself does, with the
// project's own settings (after how many days an unused prototype's copy goes,
// 0 for never): the prototypes' upkeep, and the cards' folders (idle ones
// give their packages back, those of merged or closed cards go). What may go
// stays as it is: never unsaved work, never a running or locked copy. A project with its own factory running is
// left to that factory, so two never tidy the same copies at once. Nothing
// outside the projects' copies is touched: no caches, downloads or Docker.
// When the disk is nearly full it looks every five minutes, and what was
// unused for an hour goes.

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

import { FACTORY_FOLDER, listProjects } from "@software-factory/core";

import type { TaskBoards } from "../../cards/cards-for.ts";
import { ENOUGH_ROOM_BYTES, freeOn } from "../../disk-room.ts";
import { closedProjectUpkeep } from "../../extensions/explorations/copy-upkeep.ts";
import { tidyClosedCardFolders } from "../../extensions/factory/builder/closed-project.ts";
import { notedFolders } from "../../known-folders.ts";
import { runningPort } from "../../owner/running.ts";
import { slotFillers } from "../../plugs/extension.ts";
import { tidyCopies } from "../../prototypes/upkeep.ts";
import { addOnModules } from "../modules.ts";

const HOUR_MS = 3_600_000;
const LOW_EVERY_MS = 5 * 60_000;
// How often the timer looks whether a look is due.
const TICK_MS = LOW_EVERY_MS;

export type TidyingOptions = {
  // Kobble's home folder, where the list of projects and the folders noted
  // by factories are kept.
  home: string;
  say?: (line: string) => void;
  now?: () => number;
  // Free space (the tests give their own).
  free?: (folder: string) => number;
  // Whether the project's factory runs on this computer now; the file its
  // factory keeps while it runs says so.
  running?: (project: string) => boolean;
  // The folders programs run in (the tests give none).
  inUse?: () => Promise<string[]>;
  // The trackers' boards, to know which cards are finished (the add-ons'
  // own unless given).
  boards?: TaskBoards;
};

export type TidiedProject = {
  project: string;
  // The copies taken away.
  removed: string[];
};

// Every project's folder: the hub's list, then the folders factories noted,
// each once, and only those that are still there.
export function projectsToTidy(home: string): string[] {
  const all = [
    ...listProjects(home).map((one) => one.folder),
    ...notedFolders(home),
  ].map((folder) => resolve(folder));
  return [...new Set(all)].filter((folder) => existsSync(folder));
}

const factoryRunsIn = (project: string): boolean =>
  runningPort(join(project, FACTORY_FOLDER)) !== null;

export class ProjectsTidying {
  private readonly options: TidyingOptions;
  private timer: NodeJS.Timeout | null = null;
  private last = Number.NEGATIVE_INFINITY;
  private looking: Promise<TidiedProject[]> | null = null;
  // What was kept and why, said once.
  private readonly told = new Set<string>();

  constructor(options: TidyingOptions) {
    this.options = options;
  }

  // Looks now, then about once an hour (every five minutes while a disk is
  // nearly full), until stopped.
  start(): void {
    if (this.timer) return;
    this.due();
    this.timer = setInterval(() => {
      this.due();
    }, TICK_MS);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // Looks when an hour passed since the last look, or at once when the
  // disk of a project is nearly full and five minutes did.
  due(): void {
    if (this.looking) return;
    const now = (this.options.now ?? Date.now)();
    const low = projectsToTidy(this.options.home).some((project) =>
      this.isLow(project),
    );
    if (now - this.last < (low ? LOW_EVERY_MS : HOUR_MS)) return;
    this.last = now;
    void this.tidyAll().catch(() => undefined);
  }

  // The look under way, if any, ended (for the tests).
  async settled(): Promise<void> {
    await this.looking;
  }

  // Looks at every project now, one after the other: copies are removed with
  // git, which does not like two at once in one project.
  async tidyAll(): Promise<TidiedProject[]> {
    this.looking ??= this.look().finally(() => {
      this.looking = null;
    });
    return await this.looking;
  }

  private async look(): Promise<TidiedProject[]> {
    const tidied: TidiedProject[] = [];
    for (const project of projectsToTidy(this.options.home)) {
      if ((this.options.running ?? factoryRunsIn)(project)) continue;
      const done = await this.tidy(project).catch(() => null);
      if (done) tidied.push(done);
    }
    return tidied;
  }

  private free(project: string): number {
    return (this.options.free ?? ((folder) => freeOn(folder)()))(project);
  }

  private isLow(project: string): boolean {
    return this.free(project) < ENOUGH_ROOM_BYTES;
  }

  private async tidy(project: string): Promise<TidiedProject> {
    const { say, now, inUse } = this.options;
    const prototypes = await tidyCopies({
      ...closedProjectUpkeep(project),
      ...(say ? { say } : {}),
      ...(now ? { now } : {}),
      ...(inUse ? { inUse } : {}),
      freeBytes: () => this.free(project),
      told: this.told,
    });
    await tidyClosedCardFolders({
      project,
      boards: this.options.boards ?? slotFillers(addOnModules()).tasks,
      say: (line) => {
        if (this.told.has(line)) return;
        this.told.add(line);
        (say ?? ((said) => process.stdout.write(`${said}\n`)))(line);
      },
      ...(now ? { now } : {}),
      ...(inUse ? { inUse } : {}),
    });
    return {
      project,
      removed: prototypes.removed,
    };
  }
}
