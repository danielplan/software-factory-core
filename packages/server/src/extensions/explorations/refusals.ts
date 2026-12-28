// A refusal Doodle still meets is a bug in Kobble's rules for it, not
// something the team can settle: it is filed as a signal (the tool and the
// path), through Signals' plug, and Doodle is told never to bring it to the
// team (Doodle's in-kobble.md). None is filed while Signals is not installed.
// The same refusal in the same exploration is filed once. A refusal that is
// one of Doodle's protections working is not a bug and is not filed: a push or
// `gh`, a `.env` file, a change to the product's own files (turn-prompt.ts,
// `rightsFor`). Where the computer cannot hold a shell's limits, also a
// command naming the product's main folder, a long pause or a database
// container (refused to every agent there, command-rules.ts).

import {
  type Refusal,
  refusedCommand,
  shellHolds,
} from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";

// Whether the refusal is one Doodle is given on purpose, for this product.
function isExpected(
  refusal: Refusal,
  project: string,
  holds: boolean,
): boolean {
  const { tool, path } = refusal;
  if (SECRET_FILE.test(path)) return true;
  if (tool === "Edit" || tool === "Write")
    return path.startsWith(`${project}/`);
  if (tool !== "Bash" && tool !== "PowerShell") return false;
  if (PUSH.test(path) || GH.test(path)) return true;
  return (
    !holds &&
    (path.includes(`${project}/`) ||
      path.includes(`${project} `) ||
      path.endsWith(project) ||
      refusedCommand(path, tool === "PowerShell") !== null)
  );
}

// A `.env` file, after a space, a slash, a quote or `=`, or first (never
// `process.env`); `git push`, also as `git -C <folder> push`; and `gh` as a
// command of its own, also behind `;`, `&` or `do`.
const SECRET_FILE = /(^|[\s/"'=])\.env/;
const PUSH = /(^|[\s;&|])git(\s+-C\s+\S+)?\s+push\b/;
const GH = /(^|[;&|(\n]|\bdo )[ \t]*gh(\s|$)/;

export function fileRefusals(
  signals: () => SignalsPlug | null,
  project: string,
  now: () => Date = () => new Date(),
  holds: boolean = shellHolds(),
): (exploration: string, refused: Refusal[]) => void {
  const filed = new Set<string>();
  return (exploration, refused) => {
    const plug = signals();
    if (!plug) return;
    const fresh = refused.filter((one) => {
      if (isExpected(one, project, holds)) return false;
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
        text: `Doodle's permissions refused ${one.tool} on ${one.path || "a path"} in exploration ${exploration}. Doodle works in its own copy like any coding agent, so this is a bug in the factory's rules for it, not for the team to settle.`,
      })),
    );
  };
}
