// The board work is tracked on: its name, its address and the
// site it is on, from the page's state.

import type { FactoryState } from "@/api/client";

export type Entry = FactoryState["board"][string];

// The board work is tracked on, with its name, address and the site it is
// on; none without one. A board kept on this computer has no address of
// its own: it is the Factory page itself.
export function boardOf(
  state: FactoryState,
): { name: string; href: string | null; site: string; entry: Entry } | null {
  const tracker = state.company.tracker;
  const entry = tracker === "none" ? undefined : state.board[tracker];
  return entry ? { ...whereOf(tracker, entry), entry } : null;
}

// The board's name, address and site, by tracker.
function whereOf(
  tracker: string,
  entry: Entry,
): { name: string; href: string | null; site: string } {
  const field = (key: string) => {
    const value = (entry as Record<string, unknown>)[key];
    return typeof value === "string" || typeof value === "number"
      ? String(value)
      : "";
  };
  if (tracker === "github")
    return {
      name: `board ${field("board")} of ${field("repository")} on GitHub`,
      href: `https://github.com/${field("repository")}/projects`,
      site: "GitHub",
    };
  if (tracker === "jira")
    return {
      name: `${field("project")} on Jira`,
      href: `https://${field("site")}/browse/${field("project")}`,
      site: "Jira",
    };
  if (tracker === "local")
    return { name: "this computer", href: null, site: "This computer" };
  return { name: tracker, href: "#settings", site: tracker };
}

// Where the board lives when that is elsewhere (GitHub, Jira), to open it
// there; none for a board kept on this computer, which is the Factory page.
export function elsewhereOf(
  state: FactoryState,
): { href: string; site: string } | null {
  const board = boardOf(state);
  return board?.href ? { href: board.href, site: board.site } : null;
}
