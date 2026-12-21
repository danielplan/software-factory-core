// Where the dashboard is, from the address (/explore/<id>), so a reload,
// the back button and a pasted link all land there. React Router shows the
// page (app/router.tsx); this says which page the sidebar lights and what
// is open in it. Addresses written with a # (the old way) are not
// forwarded: the server sends "/", which is Home.

import type { AddOnView } from "../api/client.ts";
import { screenOf } from "./screens.ts";

// "team" is a page one of the team's own extensions brings (/team/<id>).
// Explorations is the page "explore" and the Factory board "build" in the
// code; their addresses are the names people see (ADDRESSES).
export const PAGES = [
  "home",
  "system",
  "signals",
  "explore",
  "build",
  "testing",
  "releases",
  "retrospectives",
  "personas",
  "extensions",
  "settings",
  "team",
] as const;
export type Page = (typeof PAGES)[number];

// The pages whose address is not their id: the name the sidebar shows. The
// old address (the id) still works and turns into this one.
export const ADDRESSES: Partial<Record<string, string>> = {
  explore: "explorations",
  build: "factory",
  extensions: "marketplace",
};

// The address of a page, without what is open in it.
export const pagePath = (page: string) => `/${ADDRESSES[page] ?? page}`;

// The page, and what is open in it: an exploration, a persona. Connecting a board (/connect) is a page of its own,
// outside the sidebar.
export type Place = {
  page: Page | "connect";
  open: string | null;
};

// The page shown when the address names none: what waits for you.
const FIRST: Page = "home";

// The parts of an address: the page and what follows it. What comes after a
// # is the browser's own and never part of it.
function partsOf(address: string): { asked: string; rest: string | null } {
  const path = (address.split("#")[0] ?? "").replace(/^\//, "");
  const slash = path.indexOf("/");
  if (slash === -1) return { asked: path, rest: null };
  return { asked: path.slice(0, slash), rest: path.slice(slash + 1) || null };
}

// The page an address names and what is open in it; none for an address no
// page has. The first address ("/") is Home.
export function placeOf(address: string): Place | null {
  const { asked, rest } = partsOf(address);
  if (asked === "") return { page: FIRST, open: null };
  if (asked === "connect") return { page: asked, open: rest };
  const page = PAGES.find((one) => one === asked || ADDRESSES[one] === asked);
  return page ? { page, open: rest } : null;
}

// A persona's page (/personas/<id>), or the list.
export function personaPath(id?: string): string {
  return id ? `/personas/${encodeURIComponent(id)}` : "/personas";
}

// A signal's page (/signals/<id>), or the list.
export const signalPath = (id: string | null) =>
  id ? `/signals/${encodeURIComponent(id)}` : "/signals";

// A card on the Factory board, opened (/build?open=<number>).
export const cardPath = (number: number) => `/factory?open=${String(number)}`;

// A test's page (/testing/<id>), a new test (/testing/new, for a persona
// when given), or the list.
export function testingPath(
  open?: { test: string } | { new: string | null },
): string {
  if (!open) return "/testing";
  if ("test" in open) return `/testing/${encodeURIComponent(open.test)}`;
  return open.new
    ? `/testing/new/${encodeURIComponent(open.new)}`
    : "/testing/new";
}

// The pages of the core, always there; an extension's are there only while
// it is installed.
const CORE_PAGES = new Set<Place["page"]>([
  "home",
  "system",
  "extensions",
  "settings",
  "connect",
]);

// Whether the page of an address is there: the core's always, an extension's
// only while it is installed.
function isThere(
  place: Place,
  pages: readonly { id: string }[],
  addOns: AddOnView[],
): boolean {
  return (
    CORE_PAGES.has(place.page) ||
    pages.some((page) => page.id === place.page) ||
    (place.page === "team" &&
      place.open !== null &&
      screenOf(addOns, "pages", decodeURIComponent(place.open), true) !==
        undefined)
  );
}

// The place when its page is there, none when it is not (a removed
// extension's page): the no-page screen shows then.
export function placeShown(
  place: Place | null,
  pages: readonly { id: string }[],
  addOns: AddOnView[],
): Place | null {
  return place && isThere(place, pages, addOns) ? place : null;
}

// Why an address has no page: the extension that brought it is gone, or the
// link may be wrong.
export function noPageWhy(
  address: string,
  pages: readonly { id: string }[],
): "extension" | "link" {
  const place = placeOf(address);
  if (!place || CORE_PAGES.has(place.page)) return "link";
  return pages.some((page) => page.id === place.page) ? "link" : "extension";
}
