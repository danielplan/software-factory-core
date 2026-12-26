// The places in Kobble as the running app has them: Kobble's own pages, and
// the ones the installed extensions bring. A page's address is the name
// people see (the page's own list: dashboard/src/lib/routes.ts, ADDRESSES,
// which a test holds this one to), so Sprocket links what is there now.

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
} from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";

import { Refused } from "../refused.ts";

export const ADDRESSES: Partial<Record<string, string>> = {
  explore: "planning",
  build: "factory",
  releases: "shipping",
  extensions: "marketplace",
};
export const pagePath = (page: string) => `/${ADDRESSES[page] ?? page}`;

// Kobble's own pages, there whatever is installed. Connecting a board and a
// team's own extension's page are reached from them.
const OWN_PAGES = [
  {
    id: "home",
    name: "Home",
    about:
      "what waits for the team, and the loop from what comes in to what is done",
  },
  {
    id: "system",
    name: "System",
    about: "the product's parts, each with its light, Start, Stop and Open",
  },
  {
    id: "extensions",
    name: "Marketplace",
    about:
      "what the factory can do (extensions are installed and removed here), where code and tasks are kept, product kits",
  },
  {
    id: "settings",
    name: "Settings",
    about: "the factory itself: language, board, updates, this computer",
  },
];
export const SHOWN_PAGES = OWN_PAGES.map((page) => page.id);

// A place in Kobble: one of its pages (Kobble's own, or one an installed
// extension brings), or something open in it (/planning/X-3).
export function placeIn(to: string, pages: string[]): string {
  const place = to.trim();
  const asked = /^\/([a-z-]+)(\/[\w.~%/-]*)?$/.exec(place)?.[1];
  const there = [...SHOWN_PAGES, "connect", "team", ...pages].flatMap(
    (page) => [page, ADDRESSES[page] ?? page],
  );
  if (!asked || !there.includes(asked))
    throw new Refused(
      `“${to}” is not a place in Kobble now: say a page that is there, like /home or /settings.`,
    );
  return place;
}

// What Sprocket is told is there now: the pages, the installed extensions
// and the ones the Marketplace could install.
export function placesNow(project: string, available: Available): string {
  const loaded = loadFactory(join(project, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const own = OWN_PAGES.map(
    (page) => `- ${pagePath(page.id)} ${page.name}: ${page.about}`,
  );
  const installed = loaded.extensions.map((extension) => {
    const team = extension.pages.map((page) => `/team/${page.id} ${page.name}`);
    const pages = team.length > 0 ? team : extension.brings.pages.map(pagePath);
    const at = pages.length > 0 ? ` (${pages.join(", ")})` : "";
    return `- ${extension.name}${at}: ${extension.about}`;
  });
  const others = available.extensions
    .filter((one) => !loaded.extensions.some((on) => on.id === one.id))
    .map((one) => `- ${one.name}: ${one.about}`);
  return [
    "## Kobble as it runs now",
    `Pages:\n\n${own.join("\n")}`,
    `Installed extensions:\n\n${installed.join("\n") || "(none)"}`,
    `Not installed (the Marketplace installs them):\n\n${others.join("\n") || "(none)"}`,
    `What an extension of the team's own can do today: \`${join(skillsFolder, "factory", "extensions.md")}\`.`,
  ].join("\n\n");
}
