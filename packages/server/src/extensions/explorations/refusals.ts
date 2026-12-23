// A refusal Doodle's permissions still give it while it builds is a bug in
// Kobble's rules for it, not something the team can settle: it is filed as a
// signal (the tool and the path), through Signals' plug, and Doodle is told
// never to bring it to the team (exploration-prototype.md). None is filed
// while Signals is not installed. The same refusal in the same exploration
// is filed once. A refusal that is the protection working is not a bug and
// is not filed: a command naming the product's main folder, a `.env` file, a
// push (the rules in turn-prompt.ts, `rightsFor`), a `sleep` (refused to every
// agent). Doodle is told to read the product with its reading tools instead.

import type { Refusal } from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";

// Whether the refusal is one Doodle is given on purpose, for this product.
function isExpected(refusal: Refusal, project: string): boolean {
  const { tool, path } = refusal;
  if (SECRET_FILE.test(path)) return true;
  if (tool !== "Bash") return false;
  return (
    path.includes(`${project}/`) ||
    path.includes(`${project} `) ||
    path.endsWith(project) ||
    PUSH.test(path) ||
    SLEEP.test(path)
  );
}

// A `.env` file, after a space, a slash, a quote or `=`, or first (never
// `process.env`); `git push`, also as `git -C <folder> push`; and `sleep` as a
// command of its own, also behind `;`, `&` or `do`.
const SECRET_FILE = /(^|[\s/"'=])\.env/;
const PUSH = /(^|[\s;&|])git(\s+-C\s+\S+)?\s+push\b/;
const SLEEP = /(^|[;&|(\n]|\bdo )[ \t]*sleep\s/;

export function fileRefusals(
  signals: () => SignalsPlug | null,
  project: string,
  now: () => Date = () => new Date(),
): (exploration: string, refused: Refusal[]) => void {
  const filed = new Set<string>();
  return (exploration, refused) => {
    const plug = signals();
    if (!plug) return;
    const fresh = refused.filter((one) => {
      if (isExpected(one, project)) return false;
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
