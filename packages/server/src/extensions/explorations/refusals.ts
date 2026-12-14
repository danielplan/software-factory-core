// A refusal Doodle's permissions still give it while it builds is a bug in
// Kobble's rules for it, not something the team can settle: it is filed as a
// signal (the tool and the path), through Signals' plug, and Doodle is told
// never to bring it to the team (exploration-prototype.md). None is filed
// while Signals is not installed. The same refusal in the same exploration
// is filed once.

import type { Refusal } from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";

export function fileRefusals(
  signals: () => SignalsPlug | null,
  now: () => Date = () => new Date(),
): (exploration: string, refused: Refusal[]) => void {
  const filed = new Set<string>();
  return (exploration, refused) => {
    const plug = signals();
    if (!plug) return;
    const fresh = refused.filter((one) => {
      const key = `${exploration}:${one.tool}:${one.path}`;
      if (filed.has(key)) return false;
      filed.add(key);
      return true;
    });
    if (fresh.length === 0) return;
    plug.report(
      fresh.map((one) => ({
        type: "bug" as const,
        source: "errors" as const,
        sourceId: `doodle-refused:${exploration}:${one.tool}:${one.path}`,
        customer: null,
        persona: null,
        status: "new" as const,
        to: null,
        at: now().toISOString(),
        text: `Doodle's permissions refused ${one.tool} on ${one.path || "a path"} while it built a prototype in exploration ${exploration}. Doodle may do everything a prototype needs in its own copy, so this is a bug in the factory's rules for it, not for the team to settle.`,
      })),
    );
  };
}
