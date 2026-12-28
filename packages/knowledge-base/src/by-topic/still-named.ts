// Where an old folder is still named after the move, for a person to look
// at: sentences that describe the old folders, addresses on the code host,
// and code that builds a path from pieces. History (runs, change logs,
// decisions, sources) says what was true then and is left alone.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { HISTORY } from "../paths.ts";
import { OLD } from "./moves.ts";
import { DOCS, hasOwnDocs, insideDocs, joined, folderOf } from "./place.ts";
import type { Repo } from "./place.ts";
import { readsAsDocs, spansOf } from "./written.ts";

const PAST = [...HISTORY, /^docs\/(?:sources|decisions)\//];

// docs/ and an old folder that the move left: a pattern, or a path built from
// pieces ("docs", "reference").
const LEFT = new RegExp(
  `(^|.)${DOCS}(?:\\\\?/(?:read\\\\?/)?|["'\`]\\s*,\\s*["'\`])${OLD}(?![\\w-])`,
  "g",
);
// An old folder first in quotes or backticks, or alone as a folder.
const QUOTED = new RegExp(`(["'\`])(${OLD}/[^"'\`\\s]*)\\1`, "g");
const ALONE = new RegExp(`(?<![\\w/.@-])${OLD}/(?![\\w<{*])`);

// The lines of a file (its path and text after the move), counted from 1.
export function stillNamed(repo: Repo, file: string, text: string): number[] {
  if (PAST.some((pattern) => pattern.test(file))) return [];
  return text
    .split("\n")
    .flatMap((line, at) => (names(repo, file, line) ? [at + 1] : []));
}

function names(repo: Repo, file: string, line: string): boolean {
  if (insideDocs(file) !== null) {
    const page = { to: file, from: [file] };
    if (ALONE.test(line)) return true;
    if (spansOf(line).some((code) => readsAsDocs(repo, page, code)))
      return true;
  }
  if ([...line.matchAll(LEFT)].some((found) => isOurs(repo, file, line, found)))
    return true;
  return [...line.matchAll(QUOTED)].some(([, , path = ""]) => {
    const sure = (/^[^<>*{}$…]*/.exec(path)?.[0] ?? "").replace(/\/$/, "");
    return (
      repo.before.has(`${DOCS}/${sure}`) &&
      !repo.before.has(sure) &&
      !repo.before.has(joined(folderOf(file), sure))
    );
  });
}

// Whether it is the project's docs/: not another folder's, nor another
// site's, unless that is the code host showing a file.
function isOurs(
  repo: Repo,
  file: string,
  line: string,
  found: RegExpExecArray,
): boolean {
  if (hasOwnDocs(repo, file, "reference")) return false;
  const before = line.slice(0, found.index + (found[1]?.length ?? 0));
  const word = before.split(/[\s"'`(<[]/).at(-1) ?? "";
  if (/\/(?:blob|tree|raw|edit)\//.test(word)) return true;
  return word === "" || /(?:^|[}\\^=:,|])\\?\/?$/.test(word);
}
