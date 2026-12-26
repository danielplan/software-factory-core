// Retrospectives is no longer an extension: looking back at how a card was
// built is part of the factory. A team that had it leaves it out of its
// company file and keeps the switch as it was: on, unless a computer switched
// it off, which that computer's own file still says.

import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { saveCompany } from "@software-factory/core";

import { companyOf } from "./company-of.ts";
import type { Migrated } from "./migrations.ts";

const GONE = "retrospectives";

export function lookingBackBuiltIn(root: string): Migrated {
  const company = companyOf(root);
  const had = company.extensions.includes(GONE);
  if (!had && !company.without.includes(GONE)) return { done: [], left: [] };
  const not = (id: string) => id !== GONE;
  saveCompany(root, {
    ...company,
    extensions: company.extensions.filter(not),
    without: company.without.filter(not),
  });
  if (had)
    writeFileSync(
      join(root, "looking-back.json"),
      `${JSON.stringify({ sendToKobble: true }, null, 2)}\n`,
    );
  return {
    done: [
      had
        ? "Looking back at how a card was built is part of the factory now: Retrospectives is left out of the company file, and factory/looking-back.json keeps its switch."
        : "Retrospectives is gone: the company file no longer names it.",
    ],
    left: [],
  };
}
