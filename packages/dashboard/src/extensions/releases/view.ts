// What the Releases page shows, worked out from what the server sends: which
// state the page is in, and whether the number typed can be released. Kept
// apart from the components so it is checked on its own.

import type { Read } from "../../api/query.ts";
import type { ReleasesView } from "../../api/schemas/releases.ts";

type Connected = Extract<ReleasesView, { connected: true }>;

export type Shown =
  | { state: "loading" }
  | { state: "problem"; text: string }
  | { state: "no-repository" }
  | { state: "ready"; view: Connected };

export function shownOf(read: Read<ReleasesView>): Shown {
  if (read.problem) return { state: "problem", text: read.problem };
  if (!read.data) return { state: "loading" };
  return read.data.connected
    ? { state: "ready", view: read.data }
    : { state: "no-repository" };
}

const NUMBER = /^(\d+)\.(\d+)\.(\d+)$/;

function partsOf(number: string): number[] | null {
  const found = NUMBER.exec(number.trim());
  return found ? found.slice(1).map(Number) : null;
}

export type Problem = "not-a-number" | "not-higher" | "not-declared";

// Why the number typed cannot be released; none when it can: x.y.z, higher
// than the last, and the code's version when the code says one ahead. The
// server checks it again (and that the tag is new).
export function problemWith(
  number: string,
  last: string | null,
  declared: string | null = null,
): Problem | null {
  const parts = partsOf(number);
  if (!parts) return "not-a-number";
  const before = last ? partsOf(last) : null;
  if (before && !higher(parts, before)) return "not-higher";
  return declared && number.trim() !== declared ? "not-declared" : null;
}

// How a number goes up from the last (the server works it out the same
// way, releases/numbers.ts); none when it is not a number higher than it.
export type Bump = "first" | "patch" | "minor" | "major";

export function bumpOf(number: string, last: string | null): Bump | null {
  const parts = partsOf(number);
  if (!parts) return null;
  const before = last ? partsOf(last) : null;
  if (!before) return "first";
  if (!higher(parts, before)) return null;
  if (parts[0] !== before[0]) return "major";
  return parts[1] === before[1] ? "patch" : "minor";
}

function higher(a: number[], b: number[]): boolean {
  const at = a.findIndex((part, n) => part !== b[n]);
  return at >= 0 && (a[at] ?? 0) > (b[at] ?? 0);
}

// What the line beside the number says: the kobold's reason, or why there
// is none. The reason is the kobold's for the suggested number, so it is
// shown only while the number shown goes up the same way.
export type Why =
  | { kind: "said"; text: string }
  | { kind: "declared" }
  | { kind: "first" }
  | { kind: "chosen"; suggested: string }
  | { kind: "unknown" }
  | { kind: "nothing" };

export function whyOf(view: Connected, number: string): Why {
  const { coming, last } = view;
  if (coming.merged.length === 0) return { kind: "nothing" };
  const shown = number.trim();
  const suggested = coming.next;
  const same =
    suggested !== null && bumpOf(shown, last) === bumpOf(suggested, last);
  if (coming.why && same) return { kind: "said", text: coming.why };
  if (coming.declared && shown === coming.declared) return { kind: "declared" };
  if (last === null) return { kind: "first" };
  if (suggested !== null && !same) return { kind: "chosen", suggested };
  return { kind: "unknown" };
}
