// The kobolds, one for each kind of work Kobble does, each with the hat of
// its job: the support kobold always at the bottom of the page, the
// explorer on an exploration's canvas, the builder on the Factory board,
// the tester who plays a persona, the releaser who packs the next release,
// and the sorter of what comes in. The support kobold carries the factory's
// kobold name (lib/brand.ts).

import type { PersonaHat } from "@/api/client";
import type { Page } from "@/lib/routes";

export type KoboldId =
  "support" | "explorer" | "builder" | "tester" | "releaser" | "sorter";

export type Kobold = {
  id: KoboldId;
  name: string;
  hat: PersonaHat | "flop" | "courier";
  color: string;
  // Where it works; none for the support kobold, which is on every page.
  page: Page | null;
};

export const KOBOLDS: Kobold[] = [
  {
    id: "support",
    name: "Sprocket",
    hat: "flop",
    color: "#3156d8",
    page: null,
  },
  {
    id: "explorer",
    name: "Doodle",
    hat: "beret",
    color: "#e9a23b",
    page: "explore",
  },
  {
    id: "builder",
    name: "Bolt",
    hat: "trucker",
    color: "#1f9a6e",
    page: "build",
  },
  {
    id: "tester",
    name: "Mimic",
    hat: "cap",
    color: "#e64f86",
    page: "testing",
  },
  {
    id: "releaser",
    name: "Parcel",
    hat: "courier",
    color: "#7a4fd0",
    page: "releases",
  },
  {
    id: "sorter",
    name: "Sieve",
    hat: "phones",
    color: "#0f7f8c",
    page: "signals",
  },
];

// Everybody the page lets you meet, in the order the sidebar's "Your kobolds"
// lists them.
export type Member = {
  id: KoboldId;
  name: string;
  hat: PersonaHat | "flop" | "courier";
  color: string;
  // Where it works; none for the support kobold.
  page: Page | null;
};

const byId = (id: KoboldId): Kobold => {
  const found = KOBOLDS.find((kobold) => kobold.id === id);
  if (!found) throw new Error(`no kobold ${id}`);
  return found;
};

// Everybody the page lets you meet, in the order the sidebar's "Your
// kobolds" lists them. Doodle builds an exploration's prototypes itself.
export const TEAM: Member[] = [
  byId("support"),
  byId("explorer"),
  byId("builder"),
  byId("tester"),
  byId("releaser"),
  byId("sorter"),
];

export function memberOf(id: KoboldId): Member {
  return TEAM.find((one) => one.id === id) ?? byId("support");
}

// Who builds an exploration's prototypes, shown on their card and in the
// chat: Doodle itself.
export const MAKER = byId("explorer");
