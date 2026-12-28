// Which browsers may press the factory page's buttons (issue #1221). The page
// is served to any program on this computer, so nothing it says by itself
// proves who asks. A browser is let in once, by the owner: Kobble opens it at
// an address with a ticket that works once and for a short while, the page
// trades the ticket for the page key and keeps the key in its own storage.
// Not a cookie: the browser would send one to every other server on localhost
// too, a prototype an agent wrote among them.
//
// What it holds back is a program that can only ask over the network, such as
// an agent kept in a shell without the owner's files. A program that reads all
// of the owner's files can read the key as well.

import { randomBytes } from "node:crypto";
import { homedir } from "node:os";

import { keptKey, same } from "./kept-key.ts";
import { openInBrowser } from "./open-browser.ts";

export type PageDoor = {
  // Whether this is the page key.
  opens: (given: string) => boolean;
  // A new ticket, for the address the owner's browser is opened at.
  ticket: () => string;
  // The page key for a ticket, which is used up; none for any other.
  letIn: (ticket: string) => string | null;
  // The page key, for a device the network's key already let in.
  key: () => string;
  // Opens an address in the owner's own browser; whether it could.
  open: (address: string) => Promise<boolean>;
};

// A slow computer may take a while to open its browser.
const TICKET_MS = 2 * 60_000;

export function pageDoor(
  home = homedir(),
  { now = Date.now, open = (address: string) => openInBrowser(address) } = {},
): PageDoor {
  const key = keptKey("page-key", home);
  const tickets = new Map<string, number>();
  return {
    opens: (given) => same(given, key),
    ticket: () => {
      for (const [one, until] of tickets)
        if (until < now()) tickets.delete(one);
      const ticket = randomBytes(18).toString("base64url");
      tickets.set(ticket, now() + TICKET_MS);
      return ticket;
    },
    letIn: (ticket) => {
      const until = tickets.get(ticket);
      tickets.delete(ticket);
      return until !== undefined && until >= now() ? key : null;
    },
    key: () => key,
    open,
  };
}

// The page's address with a ticket; after the #, which a browser never sends
// on to a server or another page.
export function addressWithTicket(address: string, door: PageDoor): string {
  return `${address}/#let-in=${door.ticket()}`;
}
