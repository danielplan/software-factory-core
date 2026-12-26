// Updates: brings the newest of the project's base branch (main, or
// whatever the remote names its default: base-branch.ts) from GitHub into
// the owner's folder, so merged work runs on their computer without anyone
// typing `git pull`: from the Update button in the sidebar, and by itself
// every few minutes when the owner switched "Update by itself" on (Settings
// › Updates). It only moves the folder forward when nothing can be lost (on
// that branch, no changed file the new changes also change, no commits of
// its own; a lock file npm rewrote here is given up, as the install after
// the update writes it again, and so is a .gitignore whose added lines the
// new version has); otherwise it says why in plain words. What the factory
// itself left in the way (a run file git does not keep) is cleared first
// (in-the-way.ts). A file changed here that the new changes leave alone
// stays as it is. Either way, what comes after (installing, upgrading
// the factory, restarting what runs) is part of the update, so an update by
// itself finishes the same as a press.

import { run } from "@software-factory/core";

import { baseBranchFrom } from "../base-branch.ts";
import { clearTheWay, coveredIgnores, keptByMemory } from "./in-the-way.ts";

export type UpdatesState = {
  // The owner's "Update by itself" switch, kept per computer.
  byItself: boolean;
  looking: boolean;
  updating: boolean;
  // Changes on GitHub that this folder does not have yet, newest first.
  waiting: { count: number; titles: string[] };
  // Why the folder cannot take them now, with the files in the way.
  blocked: { reason: string; files: string[] } | null;
  // GitHub could not be reached the last time it looked.
  offline: boolean;
  lastLookAt: string | null;
  lastUpdate: { at: string; count: number } | null;
  // What the update is doing after taking the changes ("Installing what
  // they need"), while it does.
  step: string | null;
};

// What comes after the folder moved forward: the files that changed, and a
// way to say each step.
export type AfterUpdate = (
  changed: string[],
  say: (step: string) => void,
) => Promise<void>;

export type Outcome =
  | { kind: "updated"; count: number }
  | { kind: "current" }
  | { kind: "not-updated"; reason: string };

export type Git = (args: string[]) => Promise<{ ok: boolean; log: string[] }>;

// Where the owner's "Update by itself" is kept (a setting).
export type Choice = { read: () => boolean; write: (on: boolean) => void };

const SHOWN_TITLES = 8;
const SHOWN_FILES = 10;

export class ProjectUpdates {
  private readonly git: Git;
  private readonly root: string;
  // The branch it follows: the one given, else the project's base branch
  // (base-branch.ts), found at the first look.
  private readonly given: string | null;
  private branch = "";
  private readonly choice: Choice;
  private current: UpdatesState;
  private listeners = new Set<(state: UpdatesState) => void>();
  private timer: NodeJS.Timeout | null = null;
  private readonly after: AfterUpdate;
  // What an update that finds nothing new still does.
  private readonly whenCurrent: (say: (step: string) => void) => Promise<void>;

  constructor(options: {
    root: string;
    branch?: string;
    choice?: Choice;
    git?: Git;
    after?: AfterUpdate;
    whenCurrent?: (say: (step: string) => void) => Promise<void>;
  }) {
    this.git = options.git ?? gitIn(options.root);
    this.root = options.root;
    this.given = options.branch ?? null;
    this.choice = options.choice ?? { read: () => false, write: () => {} };
    this.after = options.after ?? (() => Promise.resolve());
    this.whenCurrent = options.whenCurrent ?? (() => Promise.resolve());
    this.current = {
      byItself: this.choice.read(),
      looking: false,
      updating: false,
      waiting: { count: 0, titles: [] },
      blocked: null,
      offline: false,
      lastLookAt: null,
      lastUpdate: null,
      step: null,
    };
  }

  get state(): UpdatesState {
    return this.current;
  }

  subscribe(listener: (state: UpdatesState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Asks GitHub what is new, without changing this folder.
  async look(): Promise<void> {
    if (this.current.looking || this.current.updating) return;
    this.change({ looking: true });
    try {
      await this.lookNow();
    } finally {
      this.change({ looking: false });
    }
  }

  // Takes the newest of the base branch when nothing can be lost.
  async update(): Promise<Outcome> {
    if (this.current.updating)
      return { kind: "not-updated", reason: "an update is already running" };
    this.change({ updating: true });
    try {
      return await this.updateNow();
    } finally {
      this.change({ updating: false, step: null });
    }
  }

  // Looks every few minutes; with "Update by itself" on, also updates.
  follow(everyMs = 5 * 60_000): () => void {
    const round = async () => {
      if (this.current.byItself) await this.update();
      else await this.look();
    };
    this.timer = setInterval(() => void round(), everyMs);
    this.timer.unref();
    return () => {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    };
  }

  chooseByItself(on: boolean): void {
    this.change({ byItself: on });
    this.choice.write(on);
    if (on) void this.update();
  }

  private async lookNow(): Promise<boolean> {
    this.branch ||=
      this.given ??
      (await baseBranchFrom(async (args) => {
        const answer = await this.git(args);
        return answer.ok ? answer.log.join("\n") : null;
      }));
    const fetched = await this.git(["fetch", "--quiet", "origin", this.branch]);
    const lastLookAt = new Date().toISOString();
    if (!fetched.ok) {
      this.change({ offline: true, lastLookAt });
      return false;
    }
    const [waiting, blocked] = await Promise.all([
      this.waitingChanges(),
      this.whatBlocks(),
    ]);
    this.change({ offline: false, lastLookAt, waiting, blocked });
    return true;
  }

  private async updateNow(): Promise<Outcome> {
    if (!(await this.lookNow()))
      return { kind: "not-updated", reason: "GitHub could not be reached" };
    const { waiting, blocked } = this.current;
    if (waiting.count === 0) {
      await this.whenCurrent(this.say);
      return { kind: "current" };
    }
    if (blocked) return { kind: "not-updated", reason: blocked.reason };
    const before = (await this.git(["rev-parse", "HEAD"])).log[0] ?? "";
    await this.giveUpLockFiles();
    const cleared = await clearTheWay(
      this.git,
      this.root,
      `origin/${this.branch}`,
    );
    if (cleared.length > 0)
      this.change({ step: `Cleared: ${cleared.join("; ")}` });
    const merged = await this.git([
      "merge",
      "--ff-only",
      `origin/${this.branch}`,
    ]);
    if (!merged.ok) {
      const files = filesInTheWay(merged.log);
      const reason =
        files.length > 0
          ? "files here that git does not keep would be overwritten by the new version"
          : "git could not move this folder forward";
      this.change({ blocked: { reason, files: files.slice(0, SHOWN_FILES) } });
      return { kind: "not-updated", reason };
    }
    const lastUpdate = { at: new Date().toISOString(), count: waiting.count };
    this.change({ waiting: { count: 0, titles: [] }, lastUpdate });
    const changed = await this.git(["diff", "--name-only", before, "HEAD"]);
    await this.after(changed.ok ? changed.log : [], this.say);
    return { kind: "updated", count: waiting.count };
  }

  private async waitingChanges(): Promise<UpdatesState["waiting"]> {
    const range = `HEAD..origin/${this.branch}`;
    const counted = await this.git([
      "rev-list",
      "--count",
      "--first-parent",
      range,
    ]);
    const count = Number(counted.log[0] ?? 0) || 0;
    if (count === 0) return { count, titles: [] };
    // One line per change merged into main; a pull request's merge is
    // named by its title, which git keeps on the line after "Merge pull request".
    const listed = await this.git([
      "log",
      "--first-parent",
      `--max-count=${String(SHOWN_TITLES)}`,
      "--format=%s%x1f%b%x1e",
      range,
    ]);
    return { count, titles: titlesOf(listed.log.join("\n")) };
  }

  private async whatBlocks(): Promise<UpdatesState["blocked"]> {
    const branch = (await this.git(["branch", "--show-current"])).log[0] ?? "";
    if (branch !== this.branch)
      return {
        reason: `this folder is on the branch "${branch || "none"}", not on ${this.branch}`,
        files: [],
      };
    const status = await this.git([
      "status",
      "--porcelain",
      "--untracked-files=no",
    ]);
    const changed = status.log.map((line) => line.slice(3).replaceAll('"', ""));
    const files = await this.inTheWay(changed);
    if (files.length > 0)
      return {
        reason: `${String(files.length)} file(s) in this folder were changed by hand and are not saved in git`,
        files: files.slice(0, SHOWN_FILES),
      };
    const ahead = await this.git([
      "rev-list",
      "--count",
      `origin/${this.branch}..HEAD`,
    ]);
    const own = Number(ahead.log[0] ?? 0) || 0;
    if (own > 0)
      return {
        reason: `this folder has ${String(own)} saved change(s) of its own that are not on GitHub`,
        files: [],
      };
    return null;
  }

  // The files changed here that the new changes change too: only those
  // could be lost, so only those stop the update.
  private async inTheWay(changed: string[]): Promise<string[]> {
    if (changed.length === 0) return [];
    const coming = await this.git([
      "diff",
      "--name-only",
      "HEAD",
      `origin/${this.branch}`,
    ]);
    if (!coming.ok) return changed;
    const touched = new Set(coming.log);
    const covered = new Set(await this.covered(changed));
    return changed.filter(
      (file) => touched.has(file) && !isLockFile(file) && !covered.has(file),
    );
  }

  private async covered(changed: string[]): Promise<string[]> {
    return [
      ...(await coveredIgnores(this.git, changed, `origin/${this.branch}`)),
      ...(await keptByMemory(this.git, changed)),
    ];
  }

  // The lock files changed here that the new changes change too, put back
  // as git keeps them: npm install rewrites a lock file by itself (an
  // install after the last update did), the install after this one writes
  // it again from the new package files, so nothing is lost, and leaving it
  // would stop every update that brings a new package, a new Kobble among
  // them.
  private async giveUpLockFiles(): Promise<void> {
    const status = await this.git([
      "status",
      "--porcelain",
      "--untracked-files=no",
    ]);
    const all = status.log.map((line) => line.slice(3).replaceAll('"', ""));
    const covered = new Set(await this.covered(all));
    const changed = all.filter((file) => isLockFile(file) || covered.has(file));
    if (changed.length === 0) return;
    const coming = await this.git([
      "diff",
      "--name-only",
      "HEAD",
      `origin/${this.branch}`,
    ]);
    const touched = new Set(coming.log);
    const given = changed.filter((file) => touched.has(file));
    if (given.length > 0) await this.git(["checkout", "--", ...given]);
  }

  // A step of what comes after, shown while it runs.
  private readonly say = (step: string): void => {
    this.change({ step });
  };

  private change(next: Partial<UpdatesState>): void {
    this.current = { ...this.current, ...next };
    for (const listener of this.listeners) listener(this.current);
  }
}

// Runs git in the folder and keeps its whole answer, never waiting for a
// password prompt nobody sees.
function gitIn(root: string): Git {
  return async (args) => {
    try {
      const out = await run("git", ["-C", root, ...args], {
        env: { GIT_TERMINAL_PROMPT: "0" },
      });
      return { ok: true, log: linesOf(out) };
    } catch (error) {
      return { ok: false, log: linesOf(String(error)) };
    }
  };
}

function linesOf(text: string): string[] {
  return text.split(/\r?\n/).filter((line) => line.trim() !== "");
}

// "Merge pull request #51 from …" says little; its title is the body's first line.
function titlesOf(log: string): string[] {
  return log
    .split("\x1e")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "")
    .map((entry) => {
      const [subject = "", body = ""] = entry.split("\x1f");
      const title = body.trim().split("\n")[0]?.trim() ?? "";
      return subject.startsWith("Merge pull request") && title
        ? title
        : subject;
    });
}

// npm's lock file, anywhere in the project: written by npm install, never
// by hand.
function isLockFile(file: string): boolean {
  return file === "package-lock.json" || file.endsWith("/package-lock.json");
}

// git lists the files it refuses to overwrite one per line, indented.
function filesInTheWay(log: string[]): string[] {
  return log
    .filter((line) => /^\s+\S/.test(line))
    .map((line) => line.trim())
    .filter(
      (line) => !line.startsWith("Please") && !line.startsWith("Aborting"),
    );
}
