// Run the checks: on the newest main, each product's verify and the reports,
// then the push through the git hooks.

import { headOf, publishBranch } from "./branches.ts";
import { checkOnce, type Earlier } from "./checks.ts";
import type { Answer, LineTools } from "./line-tools.ts";
import { onNewestMain } from "./newest-main.ts";
import type { Outcome } from "./walk.ts";

export class ChecksStep {
  private readonly tools: LineTools;
  private readonly turn: (prompt: string) => Promise<Answer>;
  // The checks round before, while the checks are red: the next round runs
  // only what failed and what changed since.
  private earlier: Earlier | undefined;
  // The commit the checks passed on in the run before, when only the pull
  // request is left to open: the checks do not run again on it.
  private checkedHead: string | undefined;

  constructor(tools: LineTools, turn: ChecksStep["turn"]) {
    this.tools = tools;
    this.turn = turn;
    this.checkedHead = tools.checkedHead;
  }

  async run(): Promise<Outcome> {
    const { card, at, codeHost, onActivity } = this.tools;
    const copy = await at.build();
    const checked = this.checkedHead;
    this.checkedHead = undefined;
    if (checked !== undefined && (await headOf(copy.path)) === checked)
      return { kind: "pass" };
    const clashed = await onNewestMain(copy, this.turn, card, onActivity);
    if (clashed)
      return { kind: "stop", text: clashed.blocked, note: "blocked" };
    const outcome = await checkOnce({
      copy: copy.path,
      available: this.tools.available,
      base: await codeHost.baseBranch(),
      card: card.number,
      cards: this.tools.cards,
      ...(this.tools.shell ? { shell: this.tools.shell } : {}),
      onActivity,
      publish: async () => {
        await this.tools.stillOurs?.();
        return await publishBranch(copy.path, card);
      },
      ...(this.earlier ? { earlier: this.earlier } : {}),
    });
    this.earlier =
      !outcome.passed && outcome.failed && outcome.head
        ? { failed: outcome.failed, head: outcome.head }
        : undefined;
    return outcome.passed
      ? { kind: "pass" }
      : { kind: "fail", report: outcome.report };
  }
}
