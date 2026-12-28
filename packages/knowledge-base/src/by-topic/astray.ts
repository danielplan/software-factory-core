// Pages git put beside the sections. Most of what was in docs/reference/ goes
// up into docs/ itself, so when a branch adds docs/reference/orders.md and
// main (moved) is merged into it, git moves the page to docs/orders.md. Its
// trail still says where it was written for.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { posix } from "node:path";

import { isMarkdown } from "../files.ts";
import { FOLDER_KINDS } from "../layout.ts";
import { trailOf } from "./trail.ts";

const SECTIONS = new Set([
  ...Object.keys(FOLDER_KINDS),
  "decisions",
  "sources",
]);

// Each such page with the old path it was written for, both inside docs/.
export function astray(pages: Map<string, string>): Map<string, string> {
  const found = new Map<string, string>();
  for (const [page, text] of pages) {
    const top = page.split("/")[0] ?? "";
    if (!isMarkdown(page) || page === "index.md" || SECTIONS.has(top)) continue;
    const first = trailOf(text)?.crumbs[0]?.target;
    if (first === undefined) continue;
    const old = `reference/${page}`;
    if (posix.join(posix.dirname(old), first) === "index.md")
      found.set(page, old);
  }
  return found;
}
