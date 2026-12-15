// The factory this server shows (its products, parts and settings), or its
// setup: the coach plans it with the owner, builds it (coach/configure.ts),
// and the owner opens it, then connects where work is tracked.

import { join } from "node:path";

import {
  type Available,
  type Changes,
  checkChanges,
  type Company,
  type Factory,
  FACTORY_FOLDER,
  hasFactory,
  ownExtensionsSettings,
  prepareFactory,
  saveCompany,
  saveGroup,
  type Templates,
  withTeamExtensions,
} from "@software-factory/core";
import { Launcher } from "@software-factory/launcher";

import type { Board, ChangeDraft, CreateCompany, Job, State } from "./api.ts";
import {
  type Configuration,
  configure,
  type Workshop,
} from "./coach/configure.ts";
import { Ideas } from "./coach/ideas.ts";
import { pictureIn, shownPicture } from "./coach/pictures.ts";
import { type CoachOptions, SetupCoach } from "./coach/setup-coach.ts";
import type { ToolsFor } from "./coach/setup-tools.ts";
import { addProducts } from "./create-products.ts";
import { install } from "./install.ts";
import { addOns, type Installable } from "./installables.ts";
import { Refused, refuseAny } from "./refused.ts";
import { readBoard, saveBoard } from "./connect/board-file.ts";
import { servedParts } from "./served-parts.ts";
import { factoryView, kitViews } from "./views.ts";
import { switched, trackedWith } from "./extension-switch.ts";
import { withModelChoice } from "./model-choice.ts";
import { PluggedIn } from "./plugged-in.ts";
import { writeCompany } from "./write-factory.ts";

export type SessionOptions = {
  // The project: its factory folder opens, or, without one, setup.
  project: string;
  available: Available;
  templates: Templates;
  onChange: () => void;
  // The setup coach's and the idea coach's instructions, and the trackers
  // it can set up a board with (tracker-setup.ts).
  coach: CoachOptions;
  // Tools on this computer the coach may install once agreed (computerTools).
  tools: Installable[];
};

export class Session {
  readonly options: SessionOptions;
  private root: string | null = null;
  private factory: Factory | null = null;
  // Kobble's extensions and the team's own, read again with the factory.
  private known: Available;
  private launcher: Launcher | null = null;
  private stopListening: (() => void) | null = null;
  private jobs: Job[] = [];
  // Jobs finished before the ones running now, still shown.
  private earlierJobs: Job[] = [];
  readonly coach: SetupCoach;
  // The factory's ideas, once it is open.
  private ideas: Ideas | null = null;
  // Where the server answers the coaches' tools.
  private toolsBase = "";
  // Just set up: connecting the tools comes first.
  private onboarding = false;
  // The installed extensions' plugs, once the app served them, and who
  // follows the factory opening and closing.
  readonly plugged = new PluggedIn();

  constructor(given: SessionOptions) {
    const options = (this.options = withModelChoice(given, () => this.root));
    this.known = options.available;
    this.coach = new SetupCoach({
      ...options.coach,
      project: options.project,
      kits: options.available.kits,
      installables: [...options.tools, ...addOns(options.available.extensions)],
      onChange: options.onChange,
      made: () => this.root !== null,
      plug: (name) => this.plugged.plug(name),
    });
    const root = join(options.project, FACTORY_FOLDER);
    if (hasFactory(root)) this.open(root);
  }

  // Once the server listens: without a factory, the coach starts reading
  // the project's code.
  begin(): void {
    if (!this.root) void this.coach.begin();
  }

  state(): State {
    const kits = kitViews(this.options.available.kits);
    if (!this.root || !this.factory || this.coach.building())
      return {
        mode: "setup",
        project: this.options.project,
        kits,
        jobs: this.jobs,
        coach: this.coach.view(),
      };
    return {
      mode: "factory",
      project: this.options.project,
      ...factoryView(this.factory, this.root, this.known.extensions),
      parts: servedParts(this.launcher?.state() ?? []),
      kits,
      jobs: this.jobs,
      ideas: this.ideas?.list() ?? [],
      work: this.plugged.plug("work")?.view() ?? null,
      onboarding: this.onboarding,
    };
  }

  // The first step: the project's factory folder, which opens with no
  // products yet.
  createCompany(request: CreateCompany, say?: (line: string) => void): string {
    if (this.root) throw new Refused("This factory has its company already.");
    const root = writeCompany(
      request,
      this.options.project,
      this.options.templates,
      say,
    );
    this.open(root);
    return root;
  }

  // The coach's tools: its map, and the factory's settings once building.
  coachTools(): ToolsFor {
    return {
      token: this.coach.token,
      draw: (drawing) =>
        this.coach.draw(drawing, (path) =>
          pictureIn(this.options.project, path),
        ),
      configure: (asked: Configuration) => {
        if (!this.coach.building())
          throw new Refused(
            "Plan with the owner first: build once they say so.",
          );
        return configure(this.workshop(), asked);
      },
    };
  }

  // The owner says to build the factory as planned.
  async build(): Promise<void> {
    if (this.root && !this.coach.building())
      throw new Refused("The factory is made already.");
    await this.coach.build();
  }

  // The owner opens the factory the coach made: setup is over. Connecting
  // the board work is tracked on comes first while none is connected:
  // Kobble's Factory works only from a connected board.
  openFactory(): void {
    if (!this.root) throw new Refused("There is no factory yet.");
    this.coach.finish(this.root);
    const tracker = this.factory?.company.tracker ?? "none";
    this.onboarding = tracker === "none" || !readBoard(this.root)[tracker];
    this.reload();
  }

  // A tool on this computer, installed with the system's package manager.
  async installTool(id: string): Promise<{ installed: boolean }> {
    if (!this.coach.installables.some((i) => i.id === id))
      throw new Refused(`The factory cannot install ${id}.`);
    return { installed: await this.installAll([id]) };
  }

  // Where the server answers the coaches' tools, once it listens.
  serveToolsAt(base: string): void {
    this.toolsBase = base;
    this.coach.serveToolsAt(`${base}/setup/mcp`);
    this.ideas?.serveToolsAt(`${base}/ideas/mcp`);
  }

  // The file of a picture a card shows, on the setup map or an idea's
  // (pictures.ts); none for any other path.
  picture(path: string): string | null {
    if (this.inSetup())
      return shownPicture(this.options.project, this.coach.map, path);
    return this.ideas?.shows(path) ? join(this.options.project, path) : null;
  }

  // An idea's tools: only its map.
  ideaTools(id: string): ToolsFor {
    return this.ideasOrRefuse().toolsFor(id);
  }

  ideasOrRefuse(): Ideas {
    if (!this.ideas) throw new Refused("There is no factory open.");
    return this.ideas;
  }

  ownerChangesDraft(change: ChangeDraft): void {
    if (!this.inSetup()) throw new Refused("The factory is made already.");
    this.coach.ownerChange(change);
  }

  // Where work is tracked, which ends the onboarding: a board connected and
  // checked (board.json, its secrets in settings).
  chooseBoard(
    tracker: Company["tracker"],
    entry?: Board[string],
    secrets: Changes = {},
  ) {
    const root = this.rootOrRefuse();
    if (Object.keys(secrets).length > 0)
      refuseAny(this.saveSettings(tracker, secrets).refused);
    if (entry) saveBoard(root, { ...readBoard(root), [tracker]: entry });
    this.onboarding = false;
    this.changeCompany((c) => trackedWith(c, this.known.extensions, tracker));
  }

  // An add-on switched on or off (switch.ts).
  switchAddOn(id: string, on: boolean): void {
    this.changeCompany((c) => switched(c, this.known.extensions, id, on));
  }

  // Whether the factory has this add-on on.
  isOn(id: string): boolean {
    return this.factory?.extensions.some((e) => e.id === id) ?? false;
  }

  // A settings group's new values; the refused ones say why.
  saveSettings(id: string, values: Record<string, unknown>) {
    const group = this.factory?.settings.find((g) => g.id === id);
    if (!this.root || !group) throw new Refused("There is no such setting.");
    const { changes, refused } = checkChanges(group, values);
    if (Object.keys(refused).length === 0) saveGroup(group, this.root, changes);
    if (group.id === ownExtensionsSettings.id) this.reload();
    else this.options.onChange();
    return { refused };
  }

  // What keeps the factory from working as it should, in plain words.
  problems(): string[] {
    return this.factory?.problems ?? [];
  }

  // Settings in factory.json this Kobble does not know, by full name.
  unknownSettings(): string[] {
    return this.factory?.unknownSettings ?? [];
  }

  launcherOrRefuse(): Launcher {
    if (!this.launcher) throw new Refused("There is no factory open.");
    return this.launcher;
  }

  close(): void {
    this.plugged.closed();
    this.stopListening?.();
    this.launcher?.stopNow();
    this.launcher?.close();
  }

  private open(root: string): void {
    const loaded = prepareFactory(root, this.options.available);
    if ("problem" in loaded) throw new Refused(loaded.problem);
    this.close();
    this.root = root;
    this.factory = loaded;
    this.launcher = new Launcher({ root, parts: loaded.parts });
    this.ideas = new Ideas({
      claude: this.options.coach.claude,
      root,
      project: this.options.project,
      guide: this.options.coach.ideaGuide,
      onChange: this.options.onChange,
    });
    if (this.toolsBase) this.ideas.serveToolsAt(`${this.toolsBase}/ideas/mcp`);
    this.stopListening = this.launcher.subscribe(this.options.onChange);
    this.reload();
  }

  private inSetup(): boolean {
    return !this.root || this.coach.building();
  }

  // What the coach's configure acts on: this factory, as it is made.
  private workshop(): Workshop {
    const { kits, extensions } = this.known;
    return {
      project: this.options.project,
      kits,
      root: () => this.root,
      company: () => this.factory?.company ?? null,
      makeFolder: (company) => {
        const said: string[] = [];
        this.createCompany(company, (line) => said.push(line));
        return said;
      },
      saveCompany: (company) => {
        saveCompany(this.rootOrRefuse(), company);
        this.reload();
      },
      // Made and described (create-products.ts).
      addProducts: (products) =>
        addProducts(this.rootOrRefuse(), products, kits, {
          show: (jobs) => {
            this.showJobs(jobs);
          },
          reread: () => {
            this.reload();
          },
          launcher: () => this.launcher,
        }),
      saveSettings: (group, values) => this.saveSettings(group, values),
      extensions,
      install: (ids) => this.installAll(ids),
      problems: () => this.factory?.problems ?? [],
      trackers: this.options.coach.trackers ?? [],
      connectBoard: (tracker, entry) => {
        this.chooseBoard(tracker, entry);
      },
    };
  }

  // What the factory can install, by id; its jobs stay shown beside what
  // comes next.
  private async installAll(ids: string[]): Promise<boolean> {
    const done = await install(
      this.rootOrRefuse(),
      this.coach.installables.filter((i) => ids.includes(i.id)),
      (jobs) => {
        this.showJobs(jobs);
      },
    );
    this.earlierJobs = this.jobs;
    this.reload();
    return done;
  }

  private rootOrRefuse(): string {
    if (!this.root) throw new Refused("Name your company first.");
    return this.root;
  }

  private showJobs(jobs: Job[]): void {
    this.jobs = [...this.earlierJobs, ...jobs];
    this.options.onChange();
  }

  // The company file changed, from what it says now (the owner may have
  // changed it by hand).
  private changeCompany(change: (company: Company) => Company): void {
    this.reload();
    if (!this.factory) throw new Refused("There is no factory open.");
    saveCompany(this.rootOrRefuse(), change(this.factory.company));
    this.reload();
  }

  // The factory's files changed: read again; what runs keeps running.
  private reload(): void {
    const root = this.rootOrRefuse();
    const loaded = prepareFactory(root, this.options.available);
    if ("problem" in loaded) throw new Refused(loaded.problem);
    this.factory = loaded;
    this.known = withTeamExtensions(root, this.options.available).available;
    this.launcher?.setParts(loaded.parts);
    this.plugged.opened(root);
    this.options.onChange();
  }
}
