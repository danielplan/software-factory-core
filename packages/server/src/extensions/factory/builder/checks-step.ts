// The build line's checks step (build-line.ts): on the newest main, the
// checks, then the push through the git hooks. What asks GitHub is asked
// again while it does not answer; the checks themselves run once.

import type { CodeHostCall } from "../../../code-host-calls.ts";
import { publishBranch } from "./branches.ts";
import { checkOnce, type Earlier } from "./checks.ts";
import type { LineTools } from "./line-tools.ts";
import { onNewestMain } from "./newest-main.ts";
import type { Outcome } from "./walk.ts";

type Round = {
  again: CodeHostCall;
  turn: Parameters<typeof onNewestMain>[1];
  // The checks round before, while the checks are red.
  earlier: Earlier | undefined;
};

export async function checksStep(
  tools: LineTools,
  { again, turn, earlier }: Round,
): Promise<{ outcome: Outcome; earlier: Earlier | undefined }> {
  const { card, at, codeHost, onActivity } = tools;
  const copy = await again(() => at.build());
  const clashed = await onNewestMain(copy, turn, card, onActivity);
  if (clashed)
    return {
      outcome: { kind: "stop", text: clashed.blocked, note: "blocked" },
      earlier,
    };
  const checked = await checkOnce({
    copy: copy.path,
    available: tools.available,
    base: await again(() => codeHost.baseBranch()),
    card: card.number,
    cards: tools.cards,
    ...(tools.shell ? { shell: tools.shell } : {}),
    onActivity,
    publish: async () => {
      await again(async () => tools.stillOurs?.());
      return await publishBranch(copy.path, card, again);
    },
    ...(earlier ? { earlier } : {}),
  });
  return {
    outcome: checked.passed
      ? { kind: "pass" }
      : { kind: "fail", report: checked.report },
    earlier:
      !checked.passed && checked.failed && checked.head
        ? { failed: checked.failed, head: checked.head }
        : undefined,
  };
}
