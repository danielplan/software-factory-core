// What a card's folder knows of the work saved for its card (saved-work.ts):
// the commit it last put back or wrote. Only from that commit may the folder
// move or take away what is saved: any other is work this folder never had.
// Kept as git's own refs of that one folder (refs/worktree/…): a restart
// keeps them, git never clears away what they name, and they go with the
// folder.

import { run } from "@software-factory/core";

const SAVED = "refs/worktree/kobble/saved";
// About to be saved: Kobble may close right after it was, before SAVED says so.
const NEXT = "refs/worktree/kobble/saved-next";

export class SavedMarks {
  private readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
  }

  // Whether what is saved now (null: nothing) is what the folder put back
  // or wrote last, so it may be replaced.
  async know(saved: string | null): Promise<boolean> {
    const last = await this.at(SAVED);
    return (
      saved === last || (saved !== null && saved === (await this.at(NEXT)))
    );
  }

  async next(commit: string): Promise<void> {
    await this.git("update-ref", NEXT, commit);
  }

  async set(commit: string): Promise<void> {
    await this.git("update-ref", SAVED, commit);
  }

  async clear(): Promise<void> {
    for (const ref of [SAVED, NEXT]) await this.git("update-ref", "-d", ref);
  }

  private async at(ref: string): Promise<string | null> {
    const found = await this.git("for-each-ref", "--format=%(objectname)", ref);
    return found.trim() || null;
  }

  private git(...args: string[]): Promise<string> {
    return run("git", ["-C", this.folder, ...args]);
  }
}
