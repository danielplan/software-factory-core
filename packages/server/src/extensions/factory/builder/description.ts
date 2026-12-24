// What a pull request says, laid out by the factory: what was built (the
// builder's words), what changed on screen (before and after side by side, a
// new screen alone, a flow step by step), the feature check's proof, and the
// pictures that are left, folded away. No picture appears twice.

import type { CheckedPromise } from "./check-result.ts";
import type { Picture } from "./pictures.ts";

export type Described = {
  text: string;
  pictures: Picture[];
  proof: CheckedPromise[];
  // The branch's other pictures.
  more: string[];
  link: (path: string) => string;
  // What is the same picture under two names; the path, when not said.
  same?: (path: string) => string;
};

// The most left-over pictures a description shows.
const MOST_MORE = 12;

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const cell = (text: string) => oneLine(text).replaceAll("|", "\\|");
const alt = (text: string) => oneLine(text).replace(/[[\]|]/g, "");

type Link = Described["link"];

const image = (path: string, words: string, link: Link) =>
  `![${alt(words)}](${link(path)})`;

const alone = (one: Picture, link: Link) =>
  `${image(one.path, one.caption, link)}\n\n${cell(one.caption)}`;

function pair(before: Picture, after: Picture, link: Link): string {
  const old = image(before.path, `Before: ${before.caption}`, link);
  const now = image(after.path, `After: ${after.caption}`, link);
  const shown = ["| Before | After |", "| --- | --- |", `| ${old} | ${now} |`];
  if (before.caption === after.caption)
    return `${shown.join("\n")}\n\n${cell(after.caption)}`;
  const captions = `| ${cell(before.caption)} | ${cell(after.caption)} |`;
  return [...shown, captions].join("\n");
}

// What a numbered item holds starts under its words, so the list goes on
// past item 9.
const under = (number: string) => " ".repeat(number.length + 2);

function steps(flow: Picture[], link: Link): string {
  return flow
    .map((one, at) => {
      const shown = image(one.path, one.caption, link);
      const number = String(at + 1);
      return `${number}. ${cell(one.caption)}\n\n${under(number)}${shown}`;
    })
    .join("\n\n");
}

// One group of pictures that belong together: its pairs, then its flow, then
// whatever stands alone.
function group(pictures: Picture[], link: Link): string[] {
  const of = (kind: Picture["kind"]) =>
    pictures.filter((one) => one.kind === kind);
  const before = of("before");
  const after = of("after");
  const flow = of("step");
  const pairs = Math.min(before.length, after.length);
  return [
    ...before
      .slice(0, pairs)
      .map((one, at) => pair(one, after[at] as Picture, link)),
    ...[...before.slice(pairs), ...after.slice(pairs)].map((one) =>
      alone(one, link),
    ),
    ...(flow.length > 0 ? [steps(flow, link)] : []),
    ...of("state").map((one) => alone(one, link)),
  ];
}

// The groups in the order they first appear; a picture of no group is its own.
function groups(pictures: Picture[]): Picture[][] {
  const found = new Map<string | Picture, Picture[]>();
  for (const one of pictures) {
    const key = one.group || one;
    found.set(key, [...(found.get(key) ?? []), one]);
  }
  return [...found.values()];
}

function changed(pictures: Picture[], link: Link): string {
  if (pictures.length === 0) return "";
  const shown = groups(pictures).flatMap((one) => group(one, link));
  return ["## What changed on screen", ...shown].join("\n\n");
}

function verdictOf({ verdict, why }: CheckedPromise): string {
  if (verdict === "proven") return "Proven.";
  return why ? `Not proven: ${oneLine(why)}` : "Not proven.";
}

function promise(
  one: CheckedPromise,
  at: number,
  pictures: string[],
  link: Link,
): string {
  const number = String(at + 1);
  const saw = one.saw ? ` Seen: ${oneLine(one.saw)}` : "";
  const shown = pictures.map((path, n) => {
    const words = `Proof ${number}, picture ${String(n + 1)}`;
    return `${under(number)}${image(path, words, link)}`;
  });
  return [
    `${number}. **${oneLine(one.promise)}**\n${under(number)}${verdictOf(one)}${saw}`,
    ...shown,
  ].join("\n\n");
}

// The paths whose picture was not shown before; they count as shown now.
function unseen(
  paths: string[],
  shown: Set<string>,
  same: (path: string) => string,
): string[] {
  return paths.filter((path) => {
    const key = same(path);
    if (shown.has(key)) return false;
    shown.add(key);
    return true;
  });
}

// Each promise with its own pictures, but none shown before.
function proofSection(
  proof: CheckedPromise[],
  shown: Set<string>,
  { link, same }: { link: Link; same: (path: string) => string },
): string {
  if (proof.length === 0) return "";
  const listed = proof.map((one, at) => {
    const own = unseen(one.screenshots ?? [], shown, same);
    return promise(one, at, own, link);
  });
  return ["## Proof", ...listed].join("\n\n");
}

function folded(more: string[], link: Link): string {
  if (more.length === 0) return "";
  const shown = more.map((path, at) =>
    image(path, `Picture ${String(at + 1)}`, link),
  );
  return [
    `<details>\n<summary>More pictures (${String(more.length)})</summary>`,
    ...shown,
    "</details>",
  ].join("\n\n");
}

const IMAGE_LINK = /!\[[^\]]*\]\(([^)\s]+)\)/g;

// Whether a link in the words is of this picture: written as its path, or
// linked at any commit by either code host.
function shows(target: string, path: string): boolean {
  const plain = target.replace(/\?raw=true$/, "").replaceAll("%2F", "/");
  return plain === path || ["/", "="].some((by) => plain.endsWith(by + path));
}

// The builder's words without the pictures the factory shows itself.
function without(text: string, paths: string[]): string {
  return text
    .replace(IMAGE_LINK, (whole, target: string) =>
      paths.some((path) => shows(target, path)) ? "" : whole,
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function described({
  text,
  pictures,
  proof,
  more,
  link,
  same = (path) => path,
}: Described): string {
  const paths = pictures.map((one) => one.path);
  const shown = new Set(paths.map(same));
  const onScreen = changed(pictures, link);
  const proved = proofSection(proof, shown, { link, same });
  const words = without(text, paths);
  // A picture the words still show is not shown again.
  const written = [...words.matchAll(IMAGE_LINK)].map(
    (found) => found[1] ?? "",
  );
  const left = more.filter(
    (path) => !written.some((target) => shows(target, path)),
  );
  const rest = unseen(left, shown, same).slice(0, MOST_MORE);
  return [words, onScreen, proved, folded(rest, link)]
    .filter(Boolean)
    .join("\n\n");
}
