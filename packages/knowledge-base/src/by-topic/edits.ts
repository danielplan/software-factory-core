// Changes to a text, each at its place, made in one go: the places are the
// ones in the text as it was, so no change disturbs the next.

export type Edit = { from: number; to: number; text: string };

// The text with the changes made. Of two that overlap, the one named first
// is made.
export function edited(text: string, edits: Edit[]): string {
  const taken: Edit[] = [];
  for (const edit of edits)
    if (!taken.some((one) => edit.from < one.to && one.from < edit.to))
      taken.push(edit);
  let now = text;
  for (const { from, to, text: words } of taken.toSorted(
    (a, b) => b.from - a.from,
  ))
    now = now.slice(0, from) + words + now.slice(to);
  return now;
}
