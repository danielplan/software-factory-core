// An agent's files as the tree its panel shows, and the tools and promises
// read from its tools file, so a panel holds no copy of their words.

type File = { name: string; text: string; own: boolean };
export type FileNode =
  (File & { name: string }) | { name: string; files: FileNode[] };

export function treeOf(files: readonly File[]): FileNode[] {
  const top: FileNode[] = [];
  for (const file of files) {
    const parts = file.name.split("/");
    const name = parts.pop() ?? file.name;
    let at = top;
    for (const part of parts) {
      let folder = at.find(
        (one): one is { name: string; files: FileNode[] } =>
          "files" in one && one.name === part,
      );
      if (!folder) {
        folder = { name: part, files: [] };
        at.push(folder);
      }
      at = folder.files;
    }
    at.push({ ...file, name });
  }
  return top;
}

// Each row of the table "| **name** | what it does |".
export function toolsIn(text: string): { name: string; what: string }[] {
  return text.split("\n").flatMap((line) => {
    const found = /^\|\s*\*\*(.+?)\*\*\s*\|(.*)\|\s*$/.exec(line);
    return found?.[1] && found[2]
      ? [{ name: found[1], what: found[2].trim() }]
      : [];
  });
}

// The paragraph of a tools file that says what Kobble itself holds to, after
// the table: the lines from the first one that starts in bold.
export function promisesIn(text: string): string {
  const lines = text.split("\n");
  const from = lines.findIndex((line) => line.startsWith("**"));
  return from < 0 ? "" : lines.slice(from).join("\n").trim();
}

// Which icon a tool gets: by its name, as the tools files write them.
const TOOL_KINDS: Record<string, string> = {
  card: "card",
  arrange: "arrange",
  look: "look",
  ask: "ask",
  "write the plan": "write",
  "run the app": "run",
  "use the app": "use",
  search: "search",
  "call the Expert": "call",
  park: "park",
  "send or drop": "send",
  point: "point",
  "change a card": "change",
  "list signals": "signals",
  "list tickets": "tickets",
  read: "read",
  "take out a signal": "extract",
  "write ticket": "write",
  "put away": "park",
  remember: "remember",
};

export const toolKind = (name: string): string => TOOL_KINDS[name] ?? "other";
