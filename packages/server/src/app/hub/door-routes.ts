// How a browser is let in to press the page's buttons (page-door.ts), under
// /api/page/. These are asked before a browser may press, so each says itself
// who may ask.

import type { IncomingMessage, ServerResponse } from "node:http";

import { readBody, send } from "../../http.ts";
import { addressWithTicket, type PageDoor } from "../page-door.ts";
import { type AsksToPress, mayPress, PAGE_HEADER } from "../presser.ts";
import { fromThisComputer } from "../reach.ts";

const PATH = "/api/page/";

type Asked = {
  incoming: IncomingMessage;
  url: URL;
  presser: AsksToPress;
  door: PageDoor;
};
type Answer = { status: number; body: unknown };

const NO = (error: string): Answer => ({ status: 403, body: { error } });

// This Kobble's own address, by the name it was asked at (a browser keeps its
// key for that name). The port is never taken from the request: whoever names
// their own there would get the owner's browser, with its ticket.
function ownAddress(incoming: IncomingMessage): string {
  const name = (incoming.headers.host ?? "localhost").replace(/:\d+$/, "");
  return `http://${name}:${String(incoming.socket.localPort)}`;
}

const ROUTES: Record<string, (asked: Asked) => Promise<Answer> | Answer> = {
  // Whether this browser may press.
  "GET pressing": ({ incoming, url, presser }) => ({
    status: 200,
    body: { may: mayPress(incoming, url, presser) },
  }),
  // The page key, for a ticket; or for another device of the owner's, which
  // the network's key let in already (reach.ts).
  "POST let-in": async ({ incoming, door }) => {
    if (!fromThisComputer(incoming))
      return { status: 200, body: { key: door.key() } };
    const { ticket } = (await readBody(incoming)) as { ticket?: unknown };
    const key = typeof ticket === "string" ? door.letIn(ticket) : null;
    return key === null
      ? NO("This link was used already, or is too old. Connect again.")
      : { status: 200, body: { key } };
  },
  // The owner's own browser opened with a ticket. Anybody may ask: whoever
  // asks learns nothing, and only the owner's browser gets in.
  "POST open": async ({ incoming, door }) => {
    if (!fromThisComputer(incoming)) return NO("Not here.");
    const address = addressWithTicket(ownAddress(incoming), door);
    const opened = await door.open(address);
    return { status: 200, body: { opened } };
  },
  // The link itself, for the owner's command (software-factory kobble page).
  "POST link": ({ incoming, url, presser, door }) =>
    fromThisComputer(incoming) && mayPress(incoming, url, presser)
      ? {
          status: 200,
          body: { address: addressWithTicket(ownAddress(incoming), door) },
        }
      : NO("Only the factory's page may."),
};

// Whether the request was one of these; then it is answered.
export async function answeredDoor(
  incoming: IncomingMessage,
  response: ServerResponse,
  url: URL,
  presser: AsksToPress,
): Promise<boolean> {
  if (!url.pathname.startsWith(PATH)) return false;
  const { door } = presser;
  const path = url.pathname.slice(PATH.length);
  // A Kobble that is only tried lets everybody press.
  if (!door) {
    send(response, 200, { may: true, key: "1", opened: true });
    return true;
  }
  const route = ROUTES[`${incoming.method ?? "GET"} ${path}`];
  if (!route) {
    send(response, 404, { error: "There is nothing here." });
    return true;
  }
  // Another web page cannot send this header without being asked first.
  const own =
    incoming.method === "GET" ||
    incoming.headers[PAGE_HEADER] !== undefined ||
    incoming.headers.authorization !== undefined;
  const { status, body } = own
    ? await route({ incoming, url, presser, door })
    : NO("Only the factory's page may.");
  send(response, status, body);
  return true;
}
