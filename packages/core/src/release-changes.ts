// One change of a release's notes, and the line it is written as:
// "- New: **Title.** Text". Kept apart from the notes' languages and files
// so the page can read a release's changes too.

import { z } from "zod";

export const RELEASE_CHANGE_KINDS = ["New", "Changed", "Fixed"] as const;

export const releaseChangeSchema = z.object({
  kind: z.enum(RELEASE_CHANGE_KINDS),
  // Markdown: the bold part of the line, without its stars.
  title: z.string().trim().min(1),
  // Markdown: what follows the title (may be empty).
  text: z.string().trim(),
});

export type ReleaseChange = z.infer<typeof releaseChangeSchema>;

// "- New: **Title.** Text"
export function changeLine(change: ReleaseChange): string {
  const text = change.text ? ` ${change.text}` : "";
  return `- ${change.kind}: **${change.title}**${text}`;
}

const CHANGE_START = /^[-*]\s+(New|Changed|Fixed):\s+\*\*/;

function changeOf(line: string): ReleaseChange | null {
  const start = CHANGE_START.exec(line);
  const kind = start?.[1] as ReleaseChange["kind"] | undefined;
  if (!start || !kind) return null;
  const rest = line.slice(start[0].length);
  const end = rest.indexOf("**");
  if (end < 1) return null;
  return {
    kind,
    title: rest.slice(0, end).trim(),
    text: rest.slice(end + 2).trim(),
  };
}

// The change lines of a text, in the order written; other lines are left
// out.
export function changesOf(markdown: string): ReleaseChange[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => changeOf(line.trim()))
    .filter((change) => change !== null);
}
