// Where the dashboard is, from the address (/explore/<id>), so a reload,
// the back button and a pasted link all land there. React Router shows the
// page (app/router.tsx); this says which page the sidebar lights and what
// is open in it. Addresses written with a # (the old way) are not
// forwarded: the server sends "/", which is Home.

import type { AddOnView } from "../api/client.ts";
import { screenOf } from "./screens.ts";

// "team" is a page one of the team's own extensions brings (/team/<id>).
// Planning is the page "explore", the Factory board "build" and Shipping
// "releases" in the code; their addresses are the names people see
// (ADDRESSES).
export const PAGES = [
  "home",
  "system",
  "signals",
  "explore",
  "build",
  "testing",
  "releases",
  "extensions",
  "settings",
  "team",
] as const;
export type Page = (typeof PAGES)[number];

// The pages whose address is not their id: the name the sidebar shows.
export const ADDRESSES: Partial<Record<string, string>> = {
  explore: "planning",
  build: "factory",
  releases: "shipping",
  extensions: "marketplace",
};

// Addresses that moved, and what follows them: the old names of the pages,
// and the pages that became part of another one. Each turns into the new
// address, what follows it kept where it still means something.
const MOVED: Partial<Record<string, (rest: string | null) => string>> = {
  explore: (rest) => under("/planning", rest),
  explorations: (rest) => under("/planning", rest),
  build: (rest) => under("/factory", rest),
  releases: (rest) => under("/shipping", rest),
  extensions: (rest) => under("/marketplace", rest),
  // What the look back found is on each card, on the Factory.
  retrospectives: () => "/factory",
  // Personas are on the Testing page; a persona's test is a test.
  personas: (rest) => {
    const [id, tests, test] = (rest ?? "").split("/");
    if (tests === "tests" && test) return `/testing/${test}`;
    return id ? `/testing/persona/${id}` : "/testing";
  },
};

export const MOVED_ADDRESSES = Object.keys(MOVED);

const under = (to: string, rest: string | null) =>
  rest ? `${to}/${rest}` : to;

// The new address of an old one, or null when it did not move.
export function movedTo(address: string): string | null {
  const { asked, rest } = partsOf(address);
  return Object.hasOwn(MOVED, asked) ? (MOVED[asked]?.(rest) ?? null) : null;
}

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
  const { asked, rest } = partsOf(movedTo(address) ?? address);
  if (asked === "") return { page: FIRST, open: null };
  if (asked === "connect") return { page: asked, open: rest };
  const page = PAGES.find((one) => one === asked || ADDRESSES[one] === asked);
  return page ? { page, open: rest } : null;
}

// A persona, opened on the Testing page (/testing/persona/<id>), or the page.
export function personaPath(id?: string): string {
  return id ? `/testing/persona/${encodeURIComponent(id)}` : "/testing";
}

// A signal's page (/signals/<id>), or the list.
export const signalPath = (id: string | null) =>
  id ? `/signals/${encodeURIComponent(id)}` : "/signals";

// A card on the Factory board, opened (/factory?open=<number>).
export const cardPath = (number: number) => `/factory?open=${String(number)}`;

// A test's page (/testing/<id>), the page with one persona picked for the
// next run (/testing?with=<id>), or the page.
export function testingPath(
  open?: { test: string } | { with: string },
): string {
  if (!open) return "/testing";
  if ("test" in open) return `/testing/${encodeURIComponent(open.test)}`;
  return `/testing?with=${encodeURIComponent(open.with)}`;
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
