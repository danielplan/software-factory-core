// Running prototypes: an exploration's prototypes, each in its own copy of
// the code (copies.ts), started with the company's `prototype.start` command
// and stopped with its `prototype.stop`. The start command says where the
// running version is with a line `FACTORY_URL=<address>`: until then the
// version is starting; once said, it runs there. A start command that
// starts its servers and ends is fine, as is one that keeps running (it is
// stopped with the version). What runs is known only while the factory is
// open; only where it runs and the situation it shows are kept beside its
// copy (kept-run.ts), so the factory starting again takes the same
// prototype up again.

import type { ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

import { stopTree } from "@software-factory/launcher";

import { qrOf } from "../qr.ts";
import { runningFrom } from "./adopt.ts";
import { OneAtATime } from "./one-at-a-time.ts";
import { endStrays, keepStartLog } from "./strays.ts";
import { tryStart } from "./mode-trial.ts";
import { failedWith, shortLine } from "./start-errors.ts";
import type { ModeListener } from "./mode-listener.ts";
import type { ModeOptions } from "./mode-options.ts";
import {
  finished,
  keyOf,
  KEPT_LINES,
  messageOf,
  spawnIn,
} from "./mode-process.ts";
import { Refused } from "../refused.ts";
import { keepVersion, rememberedRun } from "./kept-run.ts";
import { knownIn, pickedSituation } from "./own-situations.ts";
import { setVersionAddress } from "./set-address.ts";
import { switchVersionTo } from "./switch-to.ts";
import { startingNow, stoppedRun, type VersionRun } from "./version-run.ts";
import { companyOf, phoneUrlIn, type PrototypeCopy, urlIn } from "./copies.ts";
import { versionWorkspace } from "./workspace.ts";

export type { VersionRun } from "./version-run.ts";

// How long a start command Doodle's build proposes has to come up.
const TRIAL_WITHIN_MS = 3 * 60_000;

export class PrototypeMode {
  readonly options: ModeOptions;
  private readonly runs = new Map<string, VersionRun>();
  private readonly children = new Map<string, ChildProcess>();
  // The copy each version was brought up in: it still stops once its
  // prototype is off the board.
  private readonly broughtUp = new Map<string, PrototypeCopy>();
  // How often it was closed: a start closed on does not run its command.
  private closings = 0;
  private readonly listeners: ModeListener[] = [];
  // Starting, stopping and starting again, one at a time per version.
  private readonly lane = new OneAtATime();

  constructor(options: ModeOptions) {
    this.options = options;
  }

  // The versions prototype mode knows of now, of one idea or of all.
  view(idea?: string): VersionRun[] {
    return [...this.runs.values()].filter((r) => !idea || r.idea === idea);
  }

  // What a version is doing now; a version not seen yet is stopped.
  runOf(idea: string, version: string): VersionRun {
    return this.runs.get(keyOf(idea, version)) ?? stoppedRun(idea, version);
  }

  // Who hears what happens to the versions (the keeper, keeper.ts).
  listen(listener: ModeListener): void {
    this.listeners.push(listener);
  }

  // Where a version's copy is; none for a version that has no copy.
  private folderOf(idea: string, version: string): string | null {
    try {
      return this.copyOf(idea, version).folder;
    } catch {
      return null;
    }
  }

  // Changes what is known of a version, and says so.
  set(idea: string, version: string, change: Partial<VersionRun>): void {
    const key = keyOf(idea, version);
    const now = this.runOf(idea, version);
    // A version not seen since the factory started takes up the situation it
    // was last in.
    const folder = this.folderOf(idea, version);
    const seen = this.runs.has(key) ? now : rememberedRun(folder, now);
    const run = { ...seen, ...change };
    // A switch ends when the version runs (it shows the situation) or not.
    if (change.state === "running" && run.switching !== undefined)
      run.situation = run.switching;
    if (change.state && change.state !== "starting") delete run.switching;
    if (run.state !== "starting") run.start = null;
    if (run.making && !now.making) run.since = new Date().toISOString();
    if (run.state !== "failed") run.output = [];
    this.runs.set(key, run);
    keepVersion(folder, seen, run);
    for (const listener of this.listeners) listener.changed?.(now, run);
    this.options.onChange();
  }

  copyOf(idea: string, version: string): PrototypeCopy {
    return this.options.copyOf(idea, version);
  }

  // Whether the project says how to start a prototype (its start command
  // in factory.json); a company file that cannot be read says no.
  canStart(): boolean {
    return this.startOf() !== null;
  }

  // The start command the project names (written by the team, or worked
  // out by Doodle's build, kept as "tinker"), and who worked it out; none when there is none.
  startOf(): { command: string; by: "tinker" | null } | null {
    const prototype = this.setupOf();
    return prototype
      ? { command: prototype.start, by: prototype.by ?? null }
      : null;
  }

  // Whether the project says how to start a prototype again from fresh
  // data (its reset command in factory.json).
  canStartOver(): boolean {
    return this.setupOf()?.reset !== undefined;
  }

  // The situation a version runs in, or is being made for: the one last
  // picked, else the first (own-situations.ts); none for a project that
  // names none.
  situationOf(idea: string, version: string): string | null {
    const run = this.runOf(idea, version);
    const picked = run.switching ?? run.situation;
    return pickedSituation(
      this.options.root,
      picked ? { situation: picked } : {},
    );
  }

  // Switches a version to a situation (switch-to.ts).
  switchTo(idea: string, version: string, s: string): Promise<VersionRun> {
    return switchVersionTo(this, idea, version, s);
  }

  // The company file's prototype commands; none when it names none or
  // cannot be read.
  private setupOf() {
    try {
      return companyOf(this.options.root).prototype ?? null;
    } catch (error) {
      if (error instanceof Refused) return null;
      throw error;
    }
  }

  // Starts the version with the project's start command, in its copy (made
  // when it is not there yet). One that runs or starts is left as it is.
  start(idea: string, version: string): Promise<VersionRun> {
    return this.alone(idea, version, () => this.startNow(idea, version));
  }

  // What is asked of one version waits for what came before it.
  private alone<T>(idea: string, version: string, work: () => Promise<T>) {
    return this.lane.run(keyOf(idea, version), work);
  }

  private startNow(idea: string, version: string): Promise<VersionRun> {
    const start = companyOf(this.options.root).prototype?.start;
    if (!start)
      throw new Refused(
        "This prototype cannot run yet: the project has no start command, and the factory has not worked one out.",
      );
    const now = this.runOf(idea, version);
    if (now.state === "running" || now.state === "starting")
      return Promise.resolve(now);
    this.showStarting(idea, version);
    return this.bringUp(idea, version, start, true);
  }

  // Doodle found the version running somewhere its card does not know
  // (set-address.ts).
  setAddress(idea: string, version: string, address: string): VersionRun {
    return setVersionAddress(this, idea, version, address);
  }

  // Start over: what runs stops, and the project's reset command starts it
  // again in the place of the start command, its data made again. It shows
  // as starting at once; one that is starting already is left as it is.
  async startOver(idea: string, version: string): Promise<VersionRun> {
    const now = this.runOf(idea, version);
    if (now.state === "starting" && this.canStartOver()) return now;
    return this.again(idea, version);
  }

  // The reset command run in the place of the start command, after the
  // version is stopped.
  again(idea: string, version: string): Promise<VersionRun> {
    return this.alone(idea, version, () => this.againNow(idea, version));
  }

  private async againNow(idea: string, version: string): Promise<VersionRun> {
    const reset = this.setupOf()?.reset;
    if (!reset)
      throw new Refused(
        "This prototype cannot start over: the project has no reset command (prototype.reset in factory.json).",
      );
    this.showStarting(idea, version);
    const lines = await this.halt(idea, version);
    if (lines) {
      this.set(idea, version, { state: "failed", ...failedWith(lines) });
      return this.runOf(idea, version);
    }
    return this.bringUp(idea, version, reset);
  }

  private showStarting(idea: string, version: string): void {
    this.set(idea, version, startingNow());
  }

  // The version's copy made, then `command` run in it; unless `adopt` and
  // its server already runs from the copy (the factory started again
  // meanwhile): that one is taken, not a second one started.
  private async bringUp(
    idea: string,
    version: string,
    command: string,
    adopt = false,
  ): Promise<VersionRun> {
    const copy = this.copyOf(idea, version);
    this.broughtUp.set(keyOf(idea, version), copy);
    const closings = this.closings;
    try {
      const workspace = await versionWorkspace(this.options.project, copy);
      await this.options.beforeStart?.(idea, version, workspace);
      this.set(idea, version, {
        knows: knownIn(this.options.project, this.options.root, copy.folder),
      });
    } catch (error) {
      this.set(idea, version, {
        state: "failed",
        ...failedWith(messageOf(error).split("\n").slice(-KEPT_LINES)),
      });
      return this.runOf(idea, version);
    }
    const running = adopt ? await runningFrom(copy.folder) : null;
    // Closed while its copy was made: its command does not run.
    if (closings !== this.closings)
      this.set(idea, version, { state: "stopped", start: null });
    else if (running)
      this.set(idea, version, { state: "running", url: running });
    else {
      endStrays(copy.folder, this.children.get(keyOf(idea, version))?.pid);
      this.launch(idea, version, copy, command);
    }
    return this.runOf(idea, version);
  }

  // Stops the version: what its start command left running, then the
  // project's stop command, if it has one.
  stop(idea: string, version: string): Promise<void> {
    return this.alone(idea, version, () => this.stopNow(idea, version));
  }

  private async stopNow(idea: string, version: string): Promise<void> {
    const lines = await this.halt(idea, version);
    if (lines) {
      this.set(idea, version, { state: "failed", ...failedWith(lines) });
      return;
    }
    this.set(idea, version, {
      state: "stopped",
      url: null,
      phone: null,
      problem: null,
    });
  }

  // What the version runs is ended, then the project's stop command run;
  // the lines it printed when it failed, none when it went well.
  private async halt(idea: string, version: string): Promise<string[] | null> {
    const key = keyOf(idea, version);
    const copy = this.broughtUp.get(key) ?? this.copyOf(idea, version);
    this.end(key);
    const stop = companyOf(this.options.root).prototype?.stop;
    if (!stop || !existsSync(copy.folder)) return null;
    const { code, lines } = await finished(spawnIn(copy, stop));
    return code === 0 ? null : lines;
  }

  // Tries a start command in the copy, beside whatever else runs (mode-trial.ts).
  trial(
    idea: string,
    version: string,
    command: string,
    within = TRIAL_WITHIN_MS,
  ): Promise<{ ok: true } | { ok: false; why: string }> {
    const key = `${keyOf(idea, version)}#trial`;
    return tryStart(
      {
        project: this.options.project,
        copy: this.copyOf(idea, version),
        hold: (child) => this.children.set(key, child),
        end: () => {
          this.end(key);
        },
      },
      command,
      within,
    );
  }

  // What still runs is stopped with the factory.
  close(): void {
    this.closings += 1;
    for (const key of [...this.children.keys()]) this.end(key);
  }

  // The start command, running: its address once it says it, and why when
  // it fails.
  private launch(
    idea: string,
    version: string,
    copy: PrototypeCopy,
    command: string,
  ): void {
    const key = keyOf(idea, version);
    // One that is still there (a start stopped while its copy was made)
    // does not stay running unseen.
    this.end(key);
    // Told the situation it starts in, when the project names situations.
    const situation = this.situationOf(idea, version);
    const child = spawnIn(
      copy,
      command,
      situation ? { FACTORY_SITUATION: situation } : {},
    );
    this.children.set(key, child);
    const since = this.runOf(idea, version).start?.since;
    const step = (line: string | null) => ({
      step: "command" as const,
      line,
      since: since ?? new Date().toISOString(),
    });
    this.set(idea, version, { start: step(null) });
    const heard = (line: string) => {
      keepStartLog(copy.folder, line);
      const url = urlIn(line);
      const phone = phoneUrlIn(line);
      if (url) this.set(idea, version, { state: "running", url });
      else if (phone)
        this.set(idea, version, { phone: { url: phone, qr: qrOf(phone) } });
      else if (this.runOf(idea, version).state === "starting" && line.trim())
        this.set(idea, version, { start: step(shortLine(line)) });
    };
    void finished(child, heard).then(({ code, lines }) => {
      if (this.children.get(key) !== child) return;
      this.children.delete(key);
      const { state, url } = this.runOf(idea, version);
      keepStartLog(copy.folder, `start command ended (code ${String(code)})`);
      if (code !== 0 || state === "running") {
        this.set(idea, version, {
          state: "failed",
          ...failedWith(lines),
          ...(code === 0
            ? { problem: "Its start command ended by itself." }
            : {}),
        });
        // It had come up: it crashed (one that never came up did not).
        if (state === "running")
          for (const listener of this.listeners)
            listener.crashed?.(idea, version);
      } else if (state === "starting" || url === null) {
        // Never left running with no address to open.
        this.set(idea, version, {
          state: "failed",
          ...failedWith(lines),
          problem:
            "It started, but did not say where: the start command prints a line FACTORY_URL=<address>.",
        });
      }
    });
  }

  // A start command that still runs is ended, with all it started.
  private end(key: string): void {
    const child = this.children.get(key);
    this.children.delete(key);
    if (child?.pid === undefined || child.exitCode !== null) return;
    stopTree(child.pid);
  }
}
