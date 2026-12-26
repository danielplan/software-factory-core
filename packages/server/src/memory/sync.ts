// The memory is saved and shared by itself. What an agent or a person writes
// holds at once on this computer; Kobble puts it on a branch of its own,
// factory/memory, and pushes it about a minute after the last change, never
// to main. Another computer's changes and main's are folded in. Nothing here
// touches the project's index or branch.
//
// Two commits keep track, under refs/kobble/memory/: `seen`, the files here
// as last looked at (so an update may safely take a file back), and
// `shared`, what may leave this computer (a card's branch starts with it).

import { baseBranchOf } from "../base-branch.ts";
import {
  designPagesOf,
  type Files,
  hasMemory,
  MEMORY_PATH,
  put,
  readMemory,
} from "./files.ts";
import { type Fold, foldMain, foldRemote } from "./folds.ts";
import { Git, sameFiles } from "./git.ts";
import { privateIn } from "./screen.ts";
import { heldIn } from "./sharing.ts";
import { type MemoryState, note, saveState, stateOf } from "./state.ts";

export const MEMORY_BRANCH = "factory/memory";
export const SEEN_REF = "refs/kobble/memory/seen";
export const SHARED_REF = "refs/kobble/memory/shared";
const REMOTE_REF = `refs/remotes/origin/${MEMORY_BRANCH}`;

// Pushed this long after the last change; asked for others' this often.
export const QUIET_MS = 60_000;
export const FETCH_MS = 120_000;
// A push of the memory alone starts nothing.
const MESSAGE = "Shared memory [skip ci]";

export type Sharing = {
  project: string;
  // Whether anybody can read the project's code; asked only to share.
  isPublic: () => Promise<boolean>;
  // The names of people Kobble knows, which are never shared.
  names: () => string[];
  now?: () => number;
};

// What one look works with.
type Look = {
  state: MemoryState;
  // What Doodle is to say, by what it is about.
  say: [about: string, line: string][];
  scope: string[];
  origin: boolean;
  base: string;
  head: string | null;
};

export class MemorySync {
  private readonly on: Sharing;
  private readonly git: Git;
  private changedAt = 0;
  private fetchedAt: number | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(on: Sharing) {
    this.on = on;
    this.git = new Git(on.project);
  }

  // Looks once, one at a time.
  tick(): Promise<void> {
    const next = this.queue.then(() => this.look());
    this.queue = next.catch(() => undefined);
    return next;
  }

  private now(): number {
    return (this.on.now ?? Date.now)();
  }

  private async look(): Promise<void> {
    const at = await this.begin();
    if (!at) return;
    const local = readMemory(this.on.project, at.state.lessons);
    const seen = await this.git.commit(SEEN_REF);
    await this.restore(at, local, seen);
    if (at.origin) await this.fetch(at.base);
    const fold: Fold = {
      git: this.git,
      project: this.on.project,
      local,
      clashed: [],
    };
    await this.others(at, fold, seen);
    this.sayClashes(at, fold.clashed, local);
    await this.keep(SEEN_REF, local, seen);
    const shared = await this.share(at, local);
    at.state.head = at.head;
    this.save(at);
    if (at.origin) await this.push(at, shared);
  }

  // Nothing to do without a memory, outside git, or while the folder is on
  // another branch than the one the work goes into.
  private async begin(): Promise<Look | null> {
    const { project } = this.on;
    if (!hasMemory(project)) return null;
    if ((await this.git.tried("rev-parse", "--git-dir")) === null) return null;
    const origin =
      (await this.git.tried("remote", "get-url", "origin")) !== null;
    const base = origin ? await baseBranchOf(project) : "";
    if (origin) {
      const branch = await this.git.tried("branch", "--show-current");
      if (branch?.trim() !== base) return null;
    }
    const state = stateOf(project);
    const scope = [MEMORY_PATH, ...designPagesOf(project), ...state.lessons];
    const head = await this.git.commit("HEAD");
    return { state, say: [], scope, origin, base, head };
  }

  // Others write the state while a look runs (Doodle takes its lines), so
  // only what a look owns is put into it.
  private save({ state, say }: Look): void {
    const now = stateOf(this.on.project);
    now.head = state.head;
    now.remote = state.remote;
    now.main = state.main;
    for (const [about, line] of say) note(now, about, line);
    saveState(this.on.project, now);
  }

  // After the checkout moved (an update), a file that is as committed there
  // was not changed here: it gets what was here before.
  private async restore(
    at: Look,
    local: Files,
    seen: string | null,
  ): Promise<void> {
    if (!seen || !at.head || at.head === at.state.head) return;
    const had = await this.git.filesAt(seen, at.scope);
    const committed = await this.git.filesAt(at.head, at.scope);
    const blobs = await this.git.blobsAt(at.head, at.scope);
    const before = await this.refs(SEEN_REF, SHARED_REF, REMOTE_REF);
    for (const [path, text] of had) {
      if (local.get(path) === text || local.get(path) !== committed.get(path))
        continue;
      // Words committed here that the memory never had are a person's.
      const blob = blobs.get(path);
      if (blob && !(await this.git.versions(path, before)).has(blob)) continue;
      put(this.on.project, path, text);
      local.set(path, text);
    }
  }

  private async fetch(base: string): Promise<void> {
    const due =
      this.fetchedAt === null || this.now() - this.fetchedAt >= FETCH_MS;
    if (!due) return;
    this.fetchedAt = this.now();
    // Without internet, or no branch there yet: next time.
    await this.git.tried("fetch", "--quiet", "origin", base);
    await this.git.tried(
      "fetch",
      "--quiet",
      "origin",
      `+refs/heads/${MEMORY_BRANCH}:${REMOTE_REF}`,
    );
  }

  private async others(
    at: Look,
    fold: Fold,
    seen: string | null,
  ): Promise<void> {
    const { state, scope } = at;
    const remote = await this.git.commit(REMOTE_REF);
    if (remote && remote !== state.remote) {
      // Both sides had what was last shared, else what is committed here.
      const before = await this.git.filesAt(state.remote ?? at.head, scope);
      const theirs = await this.git.filesAt(remote, scope);
      await foldRemote(fold, before, remote, theirs, state.remote !== null);
      state.remote = remote;
    }
    const main = await this.git.commit(
      at.origin ? `refs/remotes/origin/${at.base}` : "HEAD",
    );
    if (main && state.main && main !== state.main && seen) {
      const memory = await this.refs(SHARED_REF, REMOTE_REF);
      await foldMain(fold, state.main, main, scope, memory);
    }
    state.main = main;
  }

  private async refs(...names: string[]): Promise<string[]> {
    const there: string[] = [];
    for (const name of names) if (await this.git.commit(name)) there.push(name);
    return there;
  }

  private sayClashes(at: Look, clashed: string[], local: Files): void {
    for (const path of clashed)
      at.say.push([
        `clash ${path} ${local.get(path) ?? ""}`,
        `Somebody else changed the same part of ${path} at the same time: the newer words hold. Say so, and ask if that is right.`,
      ]);
  }

  // A ref moved to these files, when they differ from what it holds.
  private async keep(
    ref: string,
    files: Files,
    parent: string | null,
  ): Promise<string> {
    const had = await this.git.commit(ref);
    if (had) {
      const paths = [...new Set([...files.keys()])];
      const now = await this.git.filesAt(had, [MEMORY_PATH, ...paths]);
      if (sameFiles(now, files)) return had;
    }
    // Each on the one before, so what was taken from it stays readable.
    const commit = await this.git.commitOf(files, had ?? parent, MESSAGE);
    await this.git.run(["update-ref", ref, commit]);
    return commit;
  }

  // What may leave this computer: the files here that may be shared, and for
  // one that may not, the version the others have already.
  private async share(at: Look, local: Files): Promise<Files> {
    const { state, scope } = at;
    const theirs = await this.git.filesAt(state.remote, scope);
    const isPublic = at.origin ? await this.on.isPublic() : false;
    const names = this.on.names();
    const shared: Files = new Map();
    for (const [path, text] of local) {
      const stays = keptBack(at.say, path, local, isPublic, names);
      const goes = stays ? theirs.get(path) : text;
      if (goes !== undefined) shared.set(path, goes);
    }
    const before = await this.git.commit(SHARED_REF);
    const commit = await this.keep(SHARED_REF, shared, state.remote);
    if (commit !== before) this.changedAt = this.now();
    return shared;
  }

  // Pushed once it is quiet, when the branch (or, before there is one, main)
  // does not have it. Refused or without internet: again later.
  private async push(at: Look, shared: Files): Promise<void> {
    const { state, scope } = at;
    const there = await this.git.filesAt(state.remote ?? state.main, scope);
    if (sameFiles(there, shared)) return;
    if (this.now() - this.changedAt < QUIET_MS) return;
    const commit = await this.git.commitOf(shared, state.remote, MESSAGE);
    const pushed = await this.git.tried(
      "push",
      "--quiet",
      "--no-verify",
      "origin",
      `${commit}:refs/heads/${MEMORY_BRANCH}`,
    );
    if (pushed === null) {
      this.fetchedAt = null;
      return;
    }
    await this.git.run(["update-ref", REMOTE_REF, commit]);
    saveState(this.on.project, { ...stateOf(this.on.project), remote: commit });
  }
}

// Whether this file stays on this computer, said once when it does.
function keptBack(
  say: Look["say"],
  path: string,
  local: Files,
  isPublic: boolean,
  names: string[],
): boolean {
  const folder = heldIn(path, local, isPublic);
  if (folder !== null) {
    say.push([
      `held ${folder}`,
      `The folder ${folder} of the memory stays on this computer until somebody says it may be shared (the project is public, or the folder is marked private). Ask that now, in one line; on a yes, add the line "May be shared: ${folder}" to ${MEMORY_PATH}/README.md.`,
    ]);
    return true;
  }
  const text = local.get(path) ?? "";
  const why = privateIn(text, names);
  if (why !== null)
    say.push([
      `screened ${path} ${String(text.length)} ${why}`,
      `${path} holds ${why}, so this change stays on this computer. Say so, and take it out: the memory names nobody.`,
    ]);
  return why !== null;
}
