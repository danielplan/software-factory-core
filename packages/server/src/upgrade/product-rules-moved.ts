// 0.16.8: what every product shares stands with the kits now, so "How every
// product is built" leaves the agents' ground rules. That file is the
// project's own: only lines still word for word the template's are taken out,
// in any wording the template ever had; what a team wrote or changed stays,
// and is named.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HEADING = "## How every product is built";

const TEMPLATES = new Set([
  [
    "- **A button that waits shows it.** A button whose press waits for the server or other slow work ",
    "shows a loading animation (a spinner on the button) and takes no second press until it is done; ",
    "then the result or the problem shows. Build this into the shared button once, not into each screen.",
  ].join(""),
  [
    "- **Dependencies point inward.** Screens and routes call services; ",
    "services use rules and declared stores; ",
    "rules import nothing from HTTP, databases, the screen or the platform. ",
    "Rules are then easy to test and reuse.",
  ].join(""),
  [
    "- **Each product is independent:** its own folder, packages, tests, `README.md`, `BLUEPRINT.md` and ",
    "`product.json`. ",
    "Products do not share code until the contracts between them are stable enough to share.",
  ].join(""),
  [
    "- **Guard important boundaries with a check.** A small architecture test that fails when a rule is ",
    "broken keeps the structure clean after we stop watching.",
  ].join(""),
  [
    "- **Names say what a thing is.** Avoid names that need history to understand, such as what a thing ",
    "replaced or where it was copied from.",
  ].join(""),
  [
    "- **One command checks everything:** each product's `verify` command (named in its `product.json`) ",
    "runs its format, code-quality, type and test checks, and must pass before a run is done.",
  ].join(""),
  [
    "- **One command checks everything:** each product's `verify` command (named in its `product.json`) ",
    "runs its format, code-quality, type and test checks, and must pass before the work is done.",
  ].join(""),
  [
    "- **One job per file.** No catch-all files (such as `utils.ts`): ",
    "they collect unrelated code and become hard to change. ",
    "Keep a helper next to the feature that uses it until a second feature needs it.",
  ].join(""),
  [
    "- **Organise by feature, then by job.** A feature lives in one folder; ",
    "inside it, each file's name says its job. ",
    "A new feature then means one new folder, and a change stays in one place.",
  ].join(""),
  [
    "- **Real data only.** Screens show real records; ",
    "missing data shows an empty, unavailable, loading or error state, never invented sample values.",
  ].join(""),
  [
    "- **Settings live in `.env`.** Addresses and test connections come from an ignored `.env`, with a ",
    "tracked `.env.example` that has no secrets.",
  ].join(""),
  [
    "- **Small, behaviour-preserving refactors.** Change structure and behaviour in separate steps, with ",
    "tests passing after each.",
  ].join(""),
  [
    "- **Split by reason to change, not by length.** Split a file when two parts change for different ",
    "reasons.",
  ].join(""),
  [
    "- **Testing:** rules get fast unit tests; ",
    "each journey gets an end-to-end check unless the card's page says why not. ",
    "Record each check's result separately: a later success can hide an earlier failure.",
  ].join(""),
  [
    "- **Testing:** rules get fast unit tests; ",
    "each journey gets an end-to-end check unless the run records why not. ",
    "Record each check's result separately: a later success can hide an earlier failure.",
  ].join(""),
  [
    "These defaults hold for every product, whatever its kind. ",
    "Each kind's kit adds its own layout and its libraries, one per job: ",
    "read a product's kit rules with `npx software-factory rules <product>` before building in it. ",
    "A job the kit's libraries table does not have gets a row in the product's `BLUEPRINT.md` (under `## ",
    "Libraries`, with why), never home-made code; the factory's checks refuse a package no table names. ",
    "The company's own conventions pages add to both.",
  ].join(""),
  [
    "These defaults hold for every product, whatever its kind. ",
    "Each kind's kit adds its own layout and tools; the company's own conventions pages add to both.",
  ].join(""),
]);

export function productRulesMoved(root: string): {
  done: string[];
  left: string[];
} {
  const nothing = { done: [], left: [] };
  const file = join(root, "AGENTS.md");
  if (!existsSync(file)) return nothing;
  const lines = readFileSync(file, "utf8").split("\n");
  const start = lines.findIndex((line) => line.trimEnd() === HEADING);
  if (start === -1) return nothing;
  const next = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  const end = next === -1 ? lines.length : next;
  const section = lines.slice(start + 1, end);
  const theirs = section.filter((line) => !TEMPLATES.has(line.trimEnd()));
  const own = theirs.filter((line) => line.trim() !== "");
  const removed = theirs.length < section.length;
  if (removed) {
    const kept = own.length > 0 ? [HEADING, "", ...own, ""] : [];
    const changed = [...lines.slice(0, start), ...kept, ...lines.slice(end)];
    writeFileSync(file, changed.join("\n"));
  }
  const named = own.map((line) => `“${line.trim()}”`).join(" ");
  return {
    done: removed
      ? [
          "The agents' ground rules no longer say how every product is built: the kits do.",
        ]
      : [],
    left:
      own.length > 0
        ? [
            `factory/AGENTS.md keeps your own lines under “How every product is built”: ${named}`,
          ]
        : [],
  };
}
