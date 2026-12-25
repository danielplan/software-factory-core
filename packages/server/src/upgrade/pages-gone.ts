// 0.16.8: pages of Build and Try it that Kobble no longer has. A project's
// copy of one (factory/build/docs/, factory/try-it/docs/) that says what
// Kobble's said is removed; one the project changed is its own: kept, and said.
// The copies in the skill folders go with the skills (install-skills.ts).

import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

// Each page with the fingerprint of every text Kobble shipped for it.
const PAGES: [guide: string, page: string, shipped: string[]][] = [
  [
    "build",
    "bugs.md",
    ["3f330abffb29fda1af71c7309546f457f0867447a52d255f14091e599e858d54"],
  ],
  [
    "build",
    "red-tests.md",
    ["b7e4776172eb4d56db13f821d93be9a7639c4e4295b559d2a46774a4bb5f9bba"],
  ],
  [
    "build",
    "design-rules.md",
    [
      "2bc5f3ddb35ab85de17dd234654355a5f63416085ccb8926c38b31d03b59460d",
      "7da07901e6ee49fede3d40bb9920dcae392f73cb07df890bac05608b757b3880",
    ],
  ],
  [
    "try-it",
    "bugs.md",
    [
      "4ca1e69b1af6b7384ae7c713ee4db6eaa65c5bbe1e7c6208a5b40591d82e7c2b",
      "42e59d6d4616fe237fd41a6325f4fff35ab9a2a1bef7c6a42001a594ce3bc8cf",
    ],
  ],
  [
    "try-it",
    "hard-to-see.md",
    [
      "dc794184f40db88089ae3c8ad2f4794d997aebfd8bef090a0252adfa093dbfd2",
      "90fd820173af4fd335f2ae790cc260147ec7f12f2b829eb818e796418fb63ec8",
    ],
  ],
];

// Line endings and space around the text are no change of the team's.
const fingerprint = (text: string) =>
  createHash("sha256")
    .update(text.replaceAll("\r\n", "\n").trim())
    .digest("hex");

export function pagesGone(root: string): { done: string[]; left: string[] } {
  const done: string[] = [];
  const left: string[] = [];
  for (const [guide, page, shipped] of PAGES) {
    const file = join(root, guide, "docs", page);
    if (!existsSync(file)) continue;
    const named = `${FACTORY_FOLDER}/${guide}/docs/${page}`;
    if (shipped.includes(fingerprint(readFileSync(file, "utf8")))) {
      rmSync(file);
      done.push(`Removed ${named}: Kobble no longer has this page.`);
    } else
      left.push(
        `Kobble no longer has the page ${named}, which you changed: it stays as it is. Put what still matters into ${FACTORY_FOLDER}/${guide}/docs/our-way.md.`,
      );
  }
  return { done, left };
}
