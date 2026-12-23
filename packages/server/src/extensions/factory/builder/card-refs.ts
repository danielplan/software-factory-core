// Kobble's own git refs for the cards, kept where the code lives so every
// computer sees the same: refs/kobble/claims/issue-7 (who builds card 7,
// claims.ts) and refs/kobble/saved/issue-7 (its work not on its branch yet,
// saved-work.ts). They are not branches: nothing lists, checks or builds
// them, and no git hook runs for them. A project without an origin keeps
// them in its own repository.

import { KOBBLE_COMMITS, run } from "@software-factory/core";

const NO_HOOKS = { LEFTHOOK: "0", GIT_TERMINAL_PROMPT: "0" };

// What a ref's commit says: whose it is, and since when.
export type RefSays = {
  sha: string;
  builder: string;
  computer: string;
  at: Date;
};

export type Signed = { builder: string; computer: string };

// A commit's message with the factory's name in it.
export const signed = (title: string, by: Signed): string =>
  `${title}\n\nbuilder: ${by.builder}\ncomputer: ${by.computer.replaceAll("\n", " ")}`;

export class CardRefs {
  private readonly project: string;
  private readonly kind: "claims" | "saved";
  // A commit never changes: what each said, once read.
  private readonly read = new Map<string, RefSays>();

  constructor(project: string, kind: "claims" | "saved") {
    this.project = project;
    this.kind = kind;
  }

  // The commit each card's ref is on.
  async list(): Promise<Map<number, string>> {
    return this.listed("*");
  }

  async at(number: number): Promise<string | null> {
    return (await this.listed(String(number))).get(number) ?? null;
  }

  // Puts the card's ref on `to` (null: takes it away), only while it is still
  // on `from` (null: not there). Git checks and moves it as one, so of two
  // factories at the same moment one succeeds: false for the other.
  async move(
    number: number,
    from: string | null,
    to: string | null,
  ): Promise<boolean> {
    const ref = this.ref(String(number));
    try {
      await this.git([
        "push",
        "--quiet",
        "--no-verify",
        `--force-with-lease=${ref}:${from ?? ""}`,
        await this.remote(),
        `${to ?? ""}:${ref}`,
      ]);
      return true;
    } catch (error) {
      // Refused, or the answer was lost on the way: the ref itself says.
      const now = await this.at(number);
      if (now === to) return true;
      if (now === from) throw error;
      return false;
    }
  }

  // What the commit says, downloaded first when it is not here.
  async says(sha: string): Promise<RefSays> {
    const known = this.read.get(sha);
    if (known) return known;
    await this.bring(sha);
    const out = await this.git(["show", "-s", "--format=%ct%n%B", sha]);
    const word = (name: string) =>
      new RegExp(`^${name}: (.*)$`, "m").exec(out)?.[1] ?? "";
    const says = {
      sha,
      builder: word("builder"),
      computer: word("computer") || "another computer",
      at: new Date(Number(out.split("\n")[0]) * 1000),
    };
    this.read.set(sha, says);
    return says;
  }

  // A commit with no files in it, only what it says.
  async note(message: string): Promise<string> {
    const nothing = (await this.git(["mktree"])).trim();
    return (
      await this.git(["commit-tree", nothing, "-m", message], KOBBLE_COMMITS)
    ).trim();
  }

  private async bring(sha: string): Promise<void> {
    const here = await this.git(["cat-file", "-e", sha]).then(
      () => true,
      () => false,
    );
    if (!here)
      await this.git([
        "fetch",
        "--quiet",
        "--no-tags",
        "--no-write-fetch-head",
        await this.remote(),
        sha,
      ]);
  }

  private async listed(which: string): Promise<Map<number, string>> {
    const out = await this.git([
      "ls-remote",
      await this.remote(),
      this.ref(which),
    ]);
    return new Map(
      [...out.matchAll(/^([0-9a-f]+)\t\S*\/issue-(\d+)$/gm)].map((found) => [
        Number(found[2]),
        found[1] ?? "",
      ]),
    );
  }

  private readonly ref = (which: string) =>
    `refs/kobble/${this.kind}/issue-${which}`;

  private async remote(): Promise<string> {
    return await this.git(["remote", "get-url", "origin"]).then(
      () => "origin",
      () => ".",
    );
  }

  private git(args: string[], env: NodeJS.ProcessEnv = {}): Promise<string> {
    return run("git", ["-C", this.project, ...args], {
      env: { ...NO_HOOKS, ...env },
    });
  }
}
