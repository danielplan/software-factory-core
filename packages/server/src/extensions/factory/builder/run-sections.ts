// A section of a Markdown page the agents write (the run file, the pull
// request's text): what lies between a heading and the next heading, so the
// factory can read what a step said under it (limited-check.ts,
// not-proven.ts).

const ANY_HEADING = /^#{1,6}\s/m;

// The text under the first heading that matches, trimmed; null when no
// heading matches, an empty string when the heading has nothing under it.
export function sectionAfter(text: string, heading: RegExp): string | null {
  const start = heading.exec(text);
  if (!start) return null;
  const after = text.slice(start.index + start[0].length);
  const end = ANY_HEADING.exec(after);
  return (end ? after.slice(0, end.index) : after).trim();
}
