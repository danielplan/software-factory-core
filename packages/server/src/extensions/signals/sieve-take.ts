// Sieve's tools for long texts and for how the team wants it: take out a
// signal (a quote must really be in the text) and remember.

import { appendFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

import { sieveFolder } from "@software-factory/skills";

import { Refused } from "../../refused.ts";
import type { SieveDeps } from "./sieve-deps.ts";

// Spaces and line breaks aside.
const flat = (text: string): string => text.replace(/\s+/g, " ").trim();

export type Taken = {
  interview: string;
  quote: string;
  meant: string;
  type: "bug" | "wish" | "feedback";
};

export function takeOut(deps: SieveDeps, asked: Taken): string {
  const interview = deps.store.get("interviews", asked.interview);
  if (!interview) throw new Refused(`There is no text ${asked.interview}.`);
  const quote = flat(asked.quote);
  if (!quote || !flat(interview.text).includes(quote))
    throw new Refused(
      "Those words are not in the text. Copy them exactly, from one place.",
    );
  const had = deps.store
    .all("signals")
    .find((one) => one.interview === interview.id && flat(one.text) === quote);
  if (had) return `That was taken out before: ${had.id}.`;
  deps.doing("Reading an interview");
  const [made] = deps.report([
    {
      type: asked.type === "wish" ? "request" : asked.type,
      source: "interview",
      sourceId: interview.id,
      customer: null,
      persona: null,
      at: interview.at,
      text: asked.quote.trim(),
      status: "new",
      to: null,
      interview: interview.id,
      summary: asked.meant.trim().slice(0, 200),
    },
  ]);
  if (!made) throw new Refused("It could not be kept.");
  deps.store.put("interviews", {
    ...interview,
    signals: [...interview.signals, made.id],
  });
  deps.saved();
  return `Taken out: ${made.id}.`;
}

const OUR_WAY = join("docs", "our-way.md");

// Adds a line to the project's "Our way", made from Kobble's the first time.
export function remember(deps: SieveDeps, line: string): string {
  const said = flat(line);
  if (!said) throw new Refused("There is nothing to remember.");
  const file = join(deps.factory, "sieve", OUR_WAY);
  if (!existsSync(file)) {
    mkdirSync(dirname(file), { recursive: true });
    copyFileSync(join(sieveFolder, OUR_WAY), file);
  }
  appendFileSync(file, `\n- ${said}\n`);
  deps.doing("Remembering how you want it");
  return "Remembered.";
}
