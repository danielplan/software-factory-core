// Run the checks: on the newest main, each product's verify and the reports,
// then the push through the git hooks.

import { headOf } from "../../../push.ts";
import { publishBranch } from "./branches.ts";
import { checkOnce, type Earlier } from "./checks.ts";
import { withRoom } from "./disk-pause.ts";
import { codeHostCall, type CodeHostCall } from "../../../code-host-calls.ts";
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

  // What asks GitHub is asked again while it does not answer, with no time
  // limit of its own; the checks themselves run once.
  private readonly again: CodeHostCall;

  constructor(tools: LineTools, turn: ChecksStep["turn"]) {
    this.tools = tools;
    this.turn = turn;
    this.checkedHead = tools.checkedHead;
    this.again = codeHostCall({
      onActivity: tools.onActivity,
      ...(tools.wait ? { wait: tools.wait } : {}),
      within: null,
    });
  }

  async run(): Promise<Outcome> {
    const { card, at, codeHost, onActivity } = this.tools;
    const copy = await this.again(() => at.build());
    const checked = this.checkedHead;
    this.checkedHead = undefined;
    if (checked !== undefined && (await headOf(copy.path)) === checked)
      return { kind: "pass" };
    const clashed = await onNewestMain(copy, this.turn, card, onActivity);
    if (clashed)
      return { kind: "stop", text: clashed.blocked, note: "blocked" };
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
        publish: async () => {
          await this.again(async () => this.tools.stillOurs?.());
          return await publishBranch(copy.path, card, this.again);
        },
        ...(this.earlier ? { earlier: this.earlier } : {}),
      });
    const outcome = await withRoom(this.tools, once, (one) => !one.passed);
    this.earlier =
      !outcome.passed && outcome.failed && outcome.head
        ? { failed: outcome.failed, head: outcome.head }
        : undefined;
    return outcome.passed
      ? { kind: "pass" }
      : { kind: "fail", report: outcome.report };
  }
}
