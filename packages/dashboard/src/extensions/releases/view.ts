// What the Shipping page shows, worked out from what the server sends: which
// state the page is in, what the line beside the number says, whether a
// number typed can be released, how the last release is going, and what a
// past release brought. Kept apart from the components so it is checked on
// its own.

import type { Read } from "../../api/query.ts";
import type { ReleasesView } from "../../api/schemas/releases.ts";
import { changesOf } from "../../../../core/src/release-changes.ts";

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

// What the line beside the number says: that the team chose it, Parcel's
// reason, or why there is none yet.
export type Why =
  | { kind: "said"; text: string }
  | { kind: "chosen" }
  | { kind: "declared" }
  | { kind: "first" }
  | { kind: "unknown" }
  | { kind: "nothing" };

export function whyOf({ coming, last }: Connected): Why {
  if (coming.next === null) return { kind: "nothing" };
  if (coming.chosen) return { kind: "chosen" };
  if (coming.why) return { kind: "said", text: coming.why };
  if (coming.declared === coming.next) return { kind: "declared" };
  if (last === null) return { kind: "first" };
  return { kind: "unknown" };
}

// How the last release is going on its way out: what GitHub and the
// project's own hook say. None of either is "shipped".
export type Going = "running" | "failed" | "shipped";

export function goingOf({ runs, hook, after }: Connected): Going {
  const states: string[] = runs.map((run) => run.state);
  if (hook && after) states.push(after.state);
  if (states.includes("running")) return "running";
  return states.includes("failed") ? "failed" : "shipped";
}

const KINDS = ["New", "Changed", "Fixed"] as const;

// The two main things a release brought, New before Changed before Fixed.
export function highlightsOf(notes: string): string[] {
  const changes = changesOf(notes);
  return KINDS.flatMap((kind) =>
    changes.filter((change) => change.kind === kind),
  )
    .slice(0, 2)
    .map((change) => change.title.replace(/\.$/, ""));
}

// Whether a release asked something of people: it raised more than the
// last number of the one before it.
export function askedSomething(
  number: string,
  before: string | undefined,
): boolean {
  const bump = before ? bumpOf(number, before) : null;
  return bump === "minor" || bump === "major";
}
