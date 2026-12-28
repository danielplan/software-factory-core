// What a knowledge base had from the template of before, with the four old
// folders explained in it: a page nobody changed gives way to the new
// template's, and so does the template's sentence in the agents' ground
// rules. What a team wrote itself stays.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { createHash } from "node:crypto";

// Each page with the fingerprint of every text Kobble shipped for it.
const SHIPPED: Record<string, readonly string[]> = {
  "index.md": ["42386e2332d53ba3", "b8dd900bcf04df35"],
  "how-to/maintain-the-knowledge-base.md": [
    "009d5672efe13ee1",
    "2f0ef4bae1d4126b",
    "7a0c456e2ddffe11",
    "9af2298b6d5c6cfd",
    "01e0301db6f636de",
    "f237870e6db23808",
    "87d4652a8e700236",
    "ee11f3aa8921c331",
    "3c759c0a6993c804",
    "2e9186628cbeaaa3",
  ],
  "explanation/index.md": ["541fbece0c93ead8"],
  "reference/index.md": ["0a7cea518f213374"],
  "how-to/index.md": ["c66fc1e13a267cc6"],
  "tutorials/index.md": ["271412591005392b"],
};

// The pages that explain how the knowledge base is sorted.
export const EXPLAINERS = ["index.md", "how-to/maintain-the-knowledge-base.md"];

// Of the old section indexes, those that only say "none yet".
const EMPTY = ["explanation/index.md", "tutorials/index.md"];

// The spaces and the width of a table don't count: a formatter sets them.
const fingerprint = (text: string): string =>
  createHash("sha256")
    .update(text.replace(/-{3,}/g, "---").replace(/\s+/g, " ").trim())
    .digest("hex")
    .slice(0, 16);

// `page` is its path inside docs/ before the move.
export const isUntouched = (page: string, text: string): boolean =>
  SHIPPED[page]?.includes(fingerprint(text)) ?? false;

export const saysNothingYet = (page: string, text: string): boolean =>
  EMPTY.includes(page) && isUntouched(page, text);

const SENTENCE =
  "organised with Diátaxis: `tutorials/` (learn by doing), `how-to/` (steps for a task), `reference/` (the products, `features/` one page per product feature, `conventions/` one page per kind of product, `lessons/` sorted the same way), `explanation/` (product intent and system context).";
const SENTENCE_NOW =
  "one folder per topic: `design/` (how the product looks and is worded), `features/` (one page per product feature), `built/` (product intent and how it fits together, `conventions/` one page per kind of product), `guides/` (steps for a task), `lessons/` (traps to avoid).";

export const sentenceNow = (text: string): string =>
  text.replaceAll(SENTENCE, SENTENCE_NOW);
