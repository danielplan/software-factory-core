// Talking about a paragraph of the plan: a click on it attaches it to what is
// typed next, as a quoted line above the words.

const LONGEST = 200;

export function planBlocks(text: string): string[] {
  const blocks: string[] = [];
  let lines: string[] = [];
  let fenced = false;
  const end = () => {
    if (lines.length > 0) blocks.push(lines.join("\n"));
    lines = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    if (!fenced && !line.trim()) end();
    else lines.push(line);
  }
  end();
  return blocks;
}

// The paragraph in plain words, cut short; null for a heading.
export function aboutText(block: string): string | null {
  if (/^#{1,6}\s/.test(block) && !block.includes("\n")) return null;
  const words = block
    .split("\n")
    .map((line) => line.trim().replace(/^(?:[-*>]|\d+\.|#{1,6}) /, ""))
    .join(" ")
    .replaceAll(/\[([^[\]]*)\]\([^()]*\)/g, "$1")
    .replaceAll(/[*`]/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();
  return words.length > LONGEST ? `${words.slice(0, LONGEST)}…` : words;
}

export const withAbout = (text: string, about: string | null) =>
  about ? `> ${about}\n\n${text}` : text;
