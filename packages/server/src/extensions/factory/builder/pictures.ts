// The pictures a build gives with its `finish` (done): each with its path in
// the copy, a caption, its kind and what belongs together. The factory lays
// them out in the pull request (description.ts), so the layout never depends
// on how an agent writes it.

import { existsSync } from "node:fs";
import { basename, extname, isAbsolute, join, relative } from "node:path";

import { z } from "zod";

export const IMAGE = /\.(png|jpe?g|gif|webp)$/i;

export const PICTURE = z.object({
  path: z.string().trim().describe("The picture's path in your copy."),
  caption: z
    .string()
    .trim()
    .describe("What it shows, in a line; never the file's name."),
  kind: z
    .enum(["before", "after", "step", "state"])
    .describe(
      "before: the screen as it is on main; after: as it is now (alone: a new screen); step: one step of a flow, in order; state: a state of a screen.",
    ),
  group: z
    .string()
    .trim()
    .optional()
    .describe(
      "What belongs together: the same short name for a before and its after, or for the steps of one flow.",
    ),
});

export type Picture = z.infer<typeof PICTURE>;

// A picture's path from the copy's top folder; null when it is not a file
// there.
export function pictureIn(copy: string, path: string): string | null {
  const own = isAbsolute(path) ? relative(copy, path) : path;
  if (own === "" || own.startsWith("..") || isAbsolute(own)) return null;
  return existsSync(join(copy, own)) ? own.replaceAll("\\", "/") : null;
}

function captionIsAName({ caption, path }: Picture): boolean {
  const name = basename(path);
  return (
    IMAGE.test(caption) ||
    [name, basename(name, extname(name))].includes(caption)
  );
}

function problemsOf(copy: string, one: Picture): string[] {
  const own = pictureIn(copy, one.path);
  const found: string[] = [];
  if (own === null)
    found.push(`the picture \`${one.path}\` is not in your copy`);
  else if (!IMAGE.test(own)) found.push(`\`${one.path}\` is not a picture`);
  else if (own.startsWith("factory/scratch/"))
    found.push(
      `git ignores \`${one.path}\`, so it would not be pushed: save it in the run's folder`,
    );
  if (!one.caption || captionIsAName(one))
    found.push("`caption`: what it shows, in words, not the file's name");
  if ((one.kind === "before" || one.kind === "step") && !one.group)
    found.push(`\`group\`: a \`${one.kind}\` says what it belongs to`);
  return found;
}

// What the pictures of a finish still lack, a line each; none: all there.
export function pictureProblems(
  pictures: Picture[] | undefined,
  copy: string,
): string[] {
  const seen = new Set<string>();
  return (pictures ?? []).flatMap((one, at) => {
    const found = problemsOf(copy, one);
    const own = pictureIn(copy, one.path);
    if (own !== null && seen.has(own))
      found.push(`\`${one.path}\` is given twice`);
    if (own !== null) seen.add(own);
    return found.map((line) => `\`pictures\` ${String(at + 1)}: ${line}`);
  });
}

// The pictures as they are kept: each by its path from the copy's top.
export function picturesOf(pictures: Picture[], copy: string): Picture[] {
  return pictures.flatMap((one) => {
    const path = pictureIn(copy, one.path);
    return path === null ? [] : [{ ...PICTURE.parse(one), path }];
  });
}
