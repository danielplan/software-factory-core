// What the feature check says for "Try it": the page to open and the situation
// to make there, under `### Try it` in its Result (check-feature/try-it.md):
//
//   - **Open:** /explore/X-1
//   - **Set up:** an exploration with the idea "…"
//
// Read from the card's own copy: its run file is on the branch.

import { runTexts, bulletText, sectionAfter } from "../builder/run-sections.ts";

const TRY_IT = /^#{2,4}\s+Try it\s*$/im;

export type HandOff = { open: string; setUp: string };

// A path in the product's page, never an address of another site.
const pathOf = (text: string): string => {
  const path = text.replace(/[`*]/g, "").trim();
  return /^\/(?!\/)\S*$/.test(path) ? path : "";
};

export function handOffFor(copy: string, card: number): HandOff {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, TRY_IT);
    if (section === null) continue;
    const lines = section.split("\n");
    return {
      open: pathOf(bulletText(lines, "Open") ?? ""),
      setUp: (bulletText(lines, "Set up") ?? "").replace(/\*\*/g, "").trim(),
    };
  }
  return { open: "", setUp: "" };
}
