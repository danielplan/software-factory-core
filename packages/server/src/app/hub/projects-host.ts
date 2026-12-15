// The projects Kobble serves at once, each with its own factory running
// in this process on a port of its own (reached only through the hub). A
// project can be stopped and started again from the page; one that cannot
// start (its folder moved, a factory that does not load) says why.

import {
  hasFactory,
  FACTORY_FOLDER,
  type Project,
} from "@software-factory/core";
import { join } from "node:path";

import type { NotStarted, StartedFactory } from "../start.ts";
import { type Badges, badgesOf, NO_BADGES } from "./badges.ts";

// What a project looks like to the page.
export type ProjectView = {
  id: string;
  name: string;
  color: string;
  folder: string;
  running: boolean;
  starting: boolean;
  // Why it is not running, in plain words; null while it runs or when it
  // was stopped on purpose.
  problem: string | null;
  // The folder has no factory yet: opening it starts setting one up.
  setup: boolean;
} & Badges;

// Starts one project's factory; the hub says how it starts again.
export type Starter = (
  project: Project,
  resume: string[],
  host: ProjectsHost,
) => Promise<StartedFactory | NotStarted>;

type Entry = {
  started: StartedFactory | null;
  starting: boolean;
  problem: string | null;
};

export class ProjectsHost {
  private readonly entries = new Map<string, Entry>();
  private readonly starter: Starter;

  constructor(starter: Starter) {
    this.starter = starter;
  }

  // Starts the project's factory; one already running or starting is left
  // alone. A project that cannot start keeps the reason.
  async start(project: Project, resume: string[] = []): Promise<void> {
    const now = this.entries.get(project.id);
    if (now?.started || now?.starting) return;
    const entry: Entry = { started: null, starting: true, problem: null };
    this.entries.set(project.id, entry);
    try {
      const result = await this.starter(project, resume, this);
      if (result.ok) entry.started = result;
      else entry.problem = result.problems.join(" ");
    } catch (error) {
      entry.problem = error instanceof Error ? error.message : String(error);
    } finally {
      entry.starting = false;
    }
  }

  // Stops the project's factory (its builder, its prototypes, its kobolds);
  // its files stay as they are.
  async stop(id: string): Promise<void> {
    const entry = this.entries.get(id);
    this.entries.delete(id);
    await entry?.started?.stop();
  }

  async stopAll(): Promise<void> {
    await Promise.all([...this.entries.keys()].map((id) => this.stop(id)));
  }

  // Where the project's factory answers, for the hub to pass requests on.
  reach(id: string): { port: number; token: string } | null {
    const started = this.entries.get(id)?.started;
    return started ? { port: started.port, token: started.token } : null;
  }

  // The parts each running project has running, to start again after the
  // hub does.
  runningParts(): Record<string, string[]> {
    return Object.fromEntries(
      [...this.entries]
        .filter(([, entry]) => entry.started)
        .map(([id, entry]) => [id, entry.started?.runningParts() ?? []]),
    );
  }

  // Whether the project was started here and has not been stopped.
  isOn(id: string): boolean {
    const entry = this.entries.get(id);
    return Boolean(entry?.started ?? entry?.starting);
  }

  async view(project: Project): Promise<ProjectView> {
    const entry = this.entries.get(project.id);
    const running = Boolean(entry?.started);
    return {
      id: project.id,
      name: project.name,
      color: project.color,
      folder: project.folder,
      running,
      starting: entry?.starting ?? false,
      problem: entry?.problem ?? null,
      setup: !hasFactory(join(project.folder, FACTORY_FOLDER)),
      ...(entry?.started ? await badgesOf(entry.started) : NO_BADGES),
    };
  }
}
