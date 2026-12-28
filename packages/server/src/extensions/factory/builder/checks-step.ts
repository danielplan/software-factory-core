// All tests: on the newest main, each product's verify and the reports, then
// the push through the git hooks. Code they passed on already is only pushed.

import { publishBranch } from "./branches.ts";
import {
  changedFiles,
  type CheckResult,
  checkOnce,
  checksFor,
  type Earlier,
} from "./checks.ts";
import { headOf } from "../../../push.ts";
import { fileHeavy, heavierReport } from "./heavy-check.ts";
import { withRoom } from "./disk-pause.ts";
import type { CodeHostCall } from "../../../code-host-calls.ts";
import { installIfStale } from "./install.ts";
import { installReport, installStop } from "./install-stop.ts";
import type { Answer, LineTools } from "./line-tools.ts";
import { codeOf, type Keeping } from "./kept.ts";
import { notKept, timedCodeHost } from "./step-parts.ts";
import { onNewestMain } from "./newest-main.ts";
import { realShell } from "../../../checks/shell.ts";
import { type Outcome, outcomeOf } from "./walk.ts";

// Bolt's turns within this step: the newest main clashes, a check got heavier.
type Turns = {
  newestMain: () => Promise<Answer>;
  heavier: (report: string) => Promise<Answer>;
};

export class ChecksStep {
  private readonly tools: LineTools;
  private readonly turns: Turns;
  // The checks round before, while the checks are red: the next round runs
  // only what failed and what changed since.
  private earlier: Earlier | undefined;
  // The code the checks passed on, among what the card's run keeps.
  private readonly keeping: Keeping;

  // What asks GitHub is asked again while it does not answer, with no time
  // limit of its own; the checks themselves run once.
  private readonly again: CodeHostCall;

  constructor(tools: LineTools, keeping: Keeping, turns: Turns) {
    this.tools = tools;
    this.keeping = keeping;
    this.turns = turns;
    this.again = timedCodeHost(tools.during ?? notKept, {
      onActivity: tools.onActivity,
      ...(tools.wait ? { wait: tools.wait } : {}),
      within: null,
    });
  }

  async run(): Promise<Outcome> {
    const { card, at, codeHost, onActivity } = this.tools;
    const copy = await this.again(() => at.build());
    const settle = () => {
      this.keeping.changedSinceTried();
      return this.turns.newestMain();
    };
    const clashed = await onNewestMain(
      copy,
      settle,
      onActivity,
      this.tools.onFiles,
    );
    if (clashed)
      return { kind: "stop", text: clashed.blocked, note: "blocked" };
    const publish = async () => {
      await this.again(async () => this.tools.stillOurs?.());
      return await (this.tools.during ?? notKept)("push", undefined, () =>
        publishBranch(copy.path, card, this.again),
      );
    };
    if (this.keeping.kept.tested === (await codeOf(copy.path))) {
      onActivity("All tests passed on this code already");
      const refused = await publish();
      return refused === null
        ? { kind: "pass" }
        : { kind: "fail", report: refused };
    }
    const base = await this.again(() => codeHost.baseBranch());
    const unready = await this.install(copy.path, base);
    if (unready) return unready;
    // What a check that got heavier says, for Bolt.
    const weight: { heavier?: string | null } = {};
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
        // Heavier than before: to Bolt first, not pushed yet.
        publish: async (results) => {
          weight.heavier = await this.weigh(results);
          return weight.heavier ?? (await publish());
        },
        ...(this.earlier ? { earlier: this.earlier } : {}),
      });
    const outcome = await withRoom(this.tools, once, (one) => !one.passed);
    if (weight.heavier) return await this.lighter(copy.path, weight.heavier);
    this.earlier =
      !outcome.passed && outcome.failed && outcome.head
        ? { failed: outcome.failed, head: outcome.head }
        : undefined;
    if (!outcome.passed) return { kind: "fail", report: outcome.report };
    this.keeping.set({ tested: await codeOf(copy.path) });
    return { kind: "pass" };
  }

  // What the checks cost, kept; what Bolt is told when this card made one
  // heavier, null when it did not.
  private async weigh(results: CheckResult[]): Promise<string | null> {
    const { costs, cards, onActivity } = this.tools;
    if (!costs) return null;
    const { heavier, heavy } = costs.weigh(results);
    await fileHeavy(cards, heavy, onActivity);
    if (heavier.length === 0) return null;
    const names = heavier.map((one) => one.check).join(", ");
    onActivity(`Heavier with this card: ${names}. Making it lighter`);
    return heavierReport(heavier);
  }

  // Bolt makes it lighter, and what it changed is checked again: no round of
  // fixing, and asked once a card, so a card never stops here for its weight.
  private async lighter(copy: string, report: string): Promise<Outcome> {
    this.earlier = { failed: [], head: await headOf(copy) };
    const outcome = outcomeOf(await this.turns.heavier(report));
    return outcome.kind === "pass" ? await this.run() : outcome;
  }

  // The packages the checks stand on, installed first: what does not install
  // is npm's to say, not a red test's. A download that did not come through
  // waits; anything else goes to Bolt with all npm said.
  private async install(copy: string, base: string): Promise<Outcome | null> {
    const { card, available } = this.tools;
    const shell = this.tools.shell ?? realShell;
    const changed = await changedFiles(copy, base);
    const folders = [
      copy,
      ...checksFor(copy, available, changed).map((check) => check.folder),
    ];
    for (const folder of new Set(folders)) {
      const installed = await withRoom(
        this.tools,
        () => installIfStale(copy, folder, shell),
        (one) => !one.ok,
      );
      if (installed.ok) continue;
      return (
        installStop(installed.output, card.thread, this.tools.now?.()) ?? {
          kind: "fail",
          report: installReport(installed.output),
        }
      );
    }
    return null;
  }
}
