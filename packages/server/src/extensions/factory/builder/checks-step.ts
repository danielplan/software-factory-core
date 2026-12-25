// All tests: on the newest main, each product's verify and the reports, then
// the push through the git hooks. Code they passed on already is only pushed.

import { publishBranch } from "./branches.ts";
import { checkOnce, type Earlier } from "./checks.ts";
import { withRoom } from "./disk-pause.ts";
import { codeHostCall, type CodeHostCall } from "../../../code-host-calls.ts";
import type { Answer, LineTools } from "./line-tools.ts";
import { codeOf, type Keeping } from "./kept.ts";
import { onNewestMain } from "./newest-main.ts";
import type { Outcome } from "./walk.ts";

export class ChecksStep {
  private readonly tools: LineTools;
  private readonly turn: (prompt: string) => Promise<Answer>;
  // The checks round before, while the checks are red: the next round runs
  // only what failed and what changed since.
  private earlier: Earlier | undefined;
  // The code the checks passed on, among what the card's run keeps.
  private readonly keeping: Keeping;

  // What asks GitHub is asked again while it does not answer, with no time
  // limit of its own; the checks themselves run once.
  private readonly again: CodeHostCall;

  constructor(tools: LineTools, keeping: Keeping, turn: ChecksStep["turn"]) {
    this.tools = tools;
    this.keeping = keeping;
    this.turn = turn;
    this.again = codeHostCall({
      onActivity: tools.onActivity,
      ...(tools.wait ? { wait: tools.wait } : {}),
      within: null,
    });
  }

  async run(): Promise<Outcome> {
    const { card, at, codeHost, onActivity } = this.tools;
    const copy = await this.again(() => at.build());
    const settle = (prompt: string) => {
      this.keeping.changedSinceTried();
      return this.turn(prompt);
    };
    const clashed = await onNewestMain(
      copy,
      settle,
      card,
      onActivity,
      this.tools.onFiles,
    );
    if (clashed)
      return { kind: "stop", text: clashed.blocked, note: "blocked" };
    const publish = async () => {
      await this.again(async () => this.tools.stillOurs?.());
      return await publishBranch(copy.path, card, this.again);
    };
    if (this.keeping.kept.tested === (await codeOf(copy.path))) {
      onActivity("All tests passed on this code already");
      const refused = await publish();
      return refused === null
        ? { kind: "pass" }
        : { kind: "fail", report: refused };
    }
    const base = await this.again(() => codeHost.baseBranch());
    const once = () =>
      checkOnce({
        copy: copy.path,
        available: this.tools.available,
        base,
        card: card.number,
        cards: this.tools.cards,
        disk: this.tools,
        ...(this.tools.shell ? { shell: this.tools.shell } : {}),
        onActivity,
        publish,
        ...(this.earlier ? { earlier: this.earlier } : {}),
      });
    const outcome = await withRoom(this.tools, once, (one) => !one.passed);
    this.earlier =
      !outcome.passed && outcome.failed && outcome.head
        ? { failed: outcome.failed, head: outcome.head }
        : undefined;
    if (!outcome.passed) return { kind: "fail", report: outcome.report };
    this.keeping.set({ tested: await codeOf(copy.path) });
    return { kind: "pass" };
  }
}
