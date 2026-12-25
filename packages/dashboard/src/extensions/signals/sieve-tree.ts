// Sieve's files as the tree the panel shows, and the tools read from the
// table in its tools file, so the panel holds no copy of their words.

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
