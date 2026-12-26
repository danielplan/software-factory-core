// A card on an exploration's board: no type, only a title and whatever Doodle
// writes into it (HTML or Markdown), shown in the interactive sketch's frame.
// Every change is a new version; an older one can be shown again and nothing
// later is lost. A card not taken is put away, never deleted.

import { z } from "zod";

import { HTML_DRAWING_MAX } from "./drawing.ts";

export const CARD_FORMATS = ["html", "md"] as const;

const versionSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  content: z.string().max(HTML_DRAWING_MAX),
  format: z.enum(CARD_FORMATS),
  at: z.iso.datetime({ offset: true }),
  by: z.enum(["kobold", "person", "expert"]),
});

export type CardVersion = z.infer<typeof versionSchema>;

export const cardThingFields = {
  // The title of the version shown.
  title: z.string().trim().min(1).max(120),
  versions: z.array(versionSchema).min(1),
  shown: z.number().int().nonnegative(),
  // Put away; `awayFor` is the card taken instead, under which it is listed.
  away: z.boolean().optional(),
  awayFor: z.string().optional(),
  // What was tapped or set on it, as last said (kobble.answer).
  // The version its frame stopped (a script error, or gone silent).
  broke: z.number().int().min(0).optional(),
  sent: z
    .strictObject({ words: z.string().max(500), state: z.string().max(5000) })
    .optional(),
};

type Versioned = { title: string; versions: CardVersion[]; shown: number };

export function shownVersion(card: Versioned): CardVersion {
  const version = card.versions[card.shown] ?? card.versions.at(-1);
  if (!version) throw new Error("A card has at least one version.");
  return version;
}

// Another version shown; one that is not there changes nothing.
export function versionShown<Card extends Versioned>(
  card: Card,
  shown: number,
): Card {
  const version = card.versions[shown];
  return version ? { ...card, shown, title: version.title } : card;
}

export function newVersion<Card extends Versioned>(
  card: Card,
  version: CardVersion,
): Card {
  const versions = [...card.versions, version];
  return {
    ...card,
    versions,
    shown: versions.length - 1,
    title: version.title,
  };
}
