// 0.16.8: pages of Build, Try it, Doodle and the Expert that Kobble no longer
// has, and Sieve's that are much shorter now. A project's copy of one
// (factory/<name>/docs/) that says what Kobble's said is removed; one the
// project changed is its own: kept, and said. The copies in the skill folders
// go with the skills (install-skills.ts).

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
  [
    "expert",
    "what-to-look-for.md",
    ["7f298a686a4e5c8870abb4dea74f19f5eaec2e23c1563fe9191c84f6b364d2ec"],
  ],
  [
    "doodle",
    "showing.md",
    [
      "c13ee873a7da5642a7f0ea563f8d12e800beb447e28ccda0c5a313cb4fdb1d48",
      "3cd392c840f198a3a89e1eac4376e2cd1c682b112ead8c04f07e558a014085dc",
    ],
  ],
  [
    "doodle",
    "technical.md",
    [
      "3f235a5a43858031d4e13b86941b5bc489992c43c5827c62d7b3d8fd1cc491c4",
      "5cae72fa58a2adb0321ba2760214a8b51e6995cfaae23a493bb80325a74b5176",
    ],
  ],
  [
    "doodle",
    "the-app.md",
    [
      "0f11bf5142ecd003be7c69fef7eec0712a74752e4585df26759fcae4d8b3c8e8",
      "de8521683a018434cb296b027fde163ae54ed28c9eee14c38e4caea6f78b7f88",
      "e933830429d03c10730f1630ad0056a04e53cb1d592fa13f4f19703512a37746",
    ],
  ],
  [
    "doodle",
    "plan.md",
    [
      "82ccec2e85f1501e6c8c82e5ba37cc2f9806aa7742862915544ab2cf1c774ede",
      "0acc39ccf72622e872791539474195a5f08f581d2b156bea8c5863093016130f",
      "f3b5050ccf255be5a57244af58366095449f92539cc1c13d5de319a34bcbcb8a",
    ],
  ],
];

// Pages that stay under their name, much shorter: an unchanged copy of an
// older text would go on replacing Kobble's.
const SHORTENED: typeof PAGES = [
  [
    "sieve",
    "tickets.md",
    [
      "5bff704fe76da2af8557b92d83ad17ec287e24e4c6f5704cad6259e784c734a7",
      "5388b9343fdf675708770208558dc9349e4f9c9b73fac4f9f1b36b6521a35727",
      "c8a5a3de5cc2c5869db5f185dc1ac18ea4be35892e06339f1db01cf8c50dc31c",
    ],
  ],
  [
    "sieve",
    "interviews.md",
    ["d29f74077866dc6b1031837b9ffdb14e076f675dad7113eca87c8c0094de8c85"],
  ],
  [
    "sieve",
    "already-known.md",
    ["74ff614f3eccbbec329de09c8c6dbde280524f0aa6afb81320926014538c7943"],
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
  for (const [pages, shorter] of [
    [PAGES, false],
    [SHORTENED, true],
  ] as const)
    for (const [guide, page, shipped] of pages) {
      const file = join(root, guide, "docs", page);
      if (!existsSync(file)) continue;
      const unchanged = shipped.includes(
        fingerprint(readFileSync(file, "utf8")),
      );
      if (unchanged) rmSync(file);
      (unchanged ? done : left).push(said(guide, page, shorter, unchanged));
    }
  return { done, left };
}

// The line about one page: removed, or kept as the team's own.
function said(
  guide: string,
  page: string,
  shorter: boolean,
  unchanged: boolean,
): string {
  const short = `${guide}/docs/${page}`;
  const named = `${FACTORY_FOLDER}/${short}`;
  const ours = `${FACTORY_FOLDER}/${guide}/docs/our-way.md`;
  if (unchanged)
    return shorter
      ? `Removed ${named}: it was an unchanged copy of an older page of Kobble's.`
      : `Removed ${named}: Kobble no longer has this page.`;
  return shorter
    ? `Kobble's page ${short} is much shorter now; you changed your copy, ${named}, so it stays and goes on replacing Kobble's.`
    : `Kobble no longer has the page ${named}, which you changed: it stays as it is. Put what still matters into ${ours}.`;
}
