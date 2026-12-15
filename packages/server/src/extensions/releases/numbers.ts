// The numbers of a product's releases: x.y.z, tagged v<x.y.z>. The next one
// follows on from the last. Most releases raise only the last number, new
// things included; the middle number goes up only when people have to do
// something, or something they relied on changes or goes away (the same rule
// the core follows, docs/reference/versions.md). The first number is never raised by
// the kobold: the team types it when it wants to. When the code already
// says the next version (codeVersion), that is the number: the release
// must match the code.

import { Refused } from "../../refused.ts";

// The number of a product with no release yet; the team can change it.
export const FIRST_NUMBER = "0.1.0";

const NUMBER = /^(\d+)\.(\d+)\.(\d+)$/;
const TAG = /^v(\d+\.\d+\.\d+)$/;

type Parts = [number, number, number];

function partsOf(number: string): Parts | null {
  const found = NUMBER.exec(number);
  return found ? [Number(found[1]), Number(found[2]), Number(found[3])] : null;
}

function compare(a: Parts, b: Parts): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

export const tagOf = (number: string) => `v${number}`;

// The number a tag stands for; none for a tag of another shape.
export function numberOfTag(tag: string): string | null {
  return TAG.exec(tag)?.[1] ?? null;
}

// The highest number among the tags (other shapes are ignored); none
// without a release.
export function lastNumber(tags: string[]): string | null {
  const numbers = tags
    .map(numberOfTag)
    .filter((number) => number !== null)
    .sort((a, b) => compare(partsOf(b) ?? [0, 0, 0], partsOf(a) ?? [0, 0, 0]));
  return numbers[0] ?? null;
}

// The number after the last: the middle one when people have to do
// something, the last one otherwise.
export function nextNumber(last: string | null, act: boolean): string {
  const parts = last ? partsOf(last) : null;
  if (!parts) return FIRST_NUMBER;
  return act
    ? `${String(parts[0])}.${String(parts[1] + 1)}.0`
    : `${String(parts[0])}.${String(parts[1])}.${String(parts[2] + 1)}`;
}

// How a number goes up from the last: the first release, the last number
// (patch), the middle one (minor) or the first one (major); none when it
// is not a number higher than the last.
export type Bump = "first" | "patch" | "minor" | "major";

export function bumpOf(number: string, last: string | null): Bump | null {
  const parts = partsOf(number);
  if (!parts) return null;
  const before = last ? partsOf(last) : null;
  if (!before) return "first";
  if (compare(parts, before) <= 0) return null;
  if (parts[0] !== before[0]) return "major";
  return parts[1] === before[1] ? "patch" : "minor";
}

// The version the code says, when it is ahead of the last release: the
// number the release has to take. None when the code says none, or one the
// last release already has (the code was not raised: the tags decide).
export function aheadOf(
  declared: string | null,
  last: string | null,
): string | null {
  return declared && bumpOf(declared, last) !== null ? declared : null;
}

// The number suggested: the code's when it is ahead, else the one after
// the last by the kobold's judgement.
export function suggestedNumber(
  last: string | null,
  act: boolean,
  declared: string | null,
): string {
  return aheadOf(declared, last) ?? nextNumber(last, act);
}

// Whether the kobold's reason fits a number that goes up this way: having
// people act raises the middle (or first) number, nothing to do only the
// last. A reason for one kind of number is never shown beside another.
export function whyFits(act: boolean, bump: Bump | null): boolean {
  if (bump === null) return false;
  if (bump === "first") return true;
  return act ? bump !== "patch" : bump === "patch";
}

// The version the code says, from a file of the repository: the core's
// own CORE_VERSION, or the root package.json's `version`; none for another
// file, no version in it, or 0.0.0 (a starter's placeholder).
export const VERSION_FILES = {
  core: "packages/core/src/version.ts",
  packageJson: "package.json",
} as const;

export type CodeVersions = { core: string | null; packageJson: string | null };

export function versionIn(path: string, text: string): string | null {
  const found = path.endsWith(".json")
    ? jsonVersion(text)
    : (/\bCORE_VERSION\s*=\s*"([^"]+)"/.exec(text)?.[1] ?? null);
  return found && partsOf(found) && found !== "0.0.0" ? found : null;
}

// The version the code declares as its next release, which the release
// then has to take; none when the tags decide. The core's CORE_VERSION is
// kept by hand as the release number, so it counts whenever it is ahead of
// the last release. A package.json's `version` is often npm's or a
// starter's default (1.0.0) and never kept up, so it counts only when it is
// the very next patch or minor after the last release, and not a release
// already: never before the first release, and never a new first number
// (0.4.2 to 1.0.0), which the team types itself.
export function codeVersion(
  said: CodeVersions,
  last: string | null,
  tags: string[],
): string | null {
  if (said.core) return aheadOf(said.core, last);
  const version = said.packageJson;
  if (!version || !last || tags.includes(tagOf(version))) return null;
  const next = [nextNumber(last, false), nextNumber(last, true)];
  return next.includes(version) ? version : null;
}

// The version the code keeps although nobody raised it since the last
// release (the core's CORE_VERSION, not ahead of the last release); none
// otherwise. It says nothing as the number (codeVersion), but a release must
// not be tagged on main as it is, for the tag would carry the old number:
// Release raises it first, through a pull request.
export function unraisedVersion(
  said: CodeVersions,
  last: string | null,
): string | null {
  return said.core !== null && aheadOf(said.core, last) === null
    ? said.core
    : null;
}

// The core's version file with CORE_VERSION set to the number; refused when
// the file keeps none there.
export function withCoreVersion(text: string, number: string): string {
  const version = /\bCORE_VERSION(\s*=\s*)"[^"]+"/;
  if (!version.test(text))
    throw new Refused(`${VERSION_FILES.core} has no CORE_VERSION to raise.`);
  return text.replace(version, `CORE_VERSION$1"${number}"`);
}

function jsonVersion(text: string): string | null {
  try {
    const read = JSON.parse(text) as { version?: unknown };
    return typeof read.version === "string" ? read.version.trim() : null;
  } catch {
    return null;
  }
}

// The number the team wants, refused with why unless it is x.y.z, higher
// than the last, not a tag there already, and the code's version when the
// code says one ahead of the last.
export function checkNumber(
  wanted: string,
  last: string | null,
  tags: string[],
  declared: string | null = null,
): string {
  const number = wanted.trim();
  const parts = partsOf(number);
  if (!parts)
    throw new Refused(
      `“${number}” is not a release number. Use three numbers with dots, like 1.4.3.`,
    );
  if (tags.includes(tagOf(number)))
    throw new Refused(`There is a release ${number} already.`);
  const before = last ? partsOf(last) : null;
  if (before && compare(parts, before) <= 0)
    throw new Refused(
      `${number} is not higher than the last release, ${last ?? ""}.`,
    );
  const ahead = aheadOf(declared, last);
  if (ahead && ahead !== number)
    throw new Refused(
      `The code says the next version is ${ahead}. Release ${ahead}, or change the version in the code first.`,
    );
  return number;
}
