// Who may press the page's buttons: the factory's own page, in a browser the
// owner let in (PAGE_HEADER carries its key, page-door.ts), so neither
// another web page nor another program can; and the owner's own assistant on this
// computer, with the owner token (decision 0072), except the releases,
// which go out to every factory and stay the owner's own press on the page.

import type { IncomingMessage } from "node:http";

import { carriesToken, OWNER_TOKEN_FILE } from "../app-token.ts";
import type { AppReach } from "./app-api.ts";
import type { PageDoor } from "./page-door.ts";
import { fromThisComputer } from "./reach.ts";

export const PAGE_HEADER = "x-software-factory";

const OWNER_ONLY = /^\/api\/(releases|updates\/prepare-release)\b/;

// A read that gives away a key or what only the owner may see: asked like a
// press.
const OWNERS_READS = new Set(["/api/kobble/factory/history", "/api/lan"]);

export const asksToPress = (incoming: IncomingMessage, url: URL): boolean =>
  incoming.method === "POST" || OWNERS_READS.has(url.pathname);

export type AsksToPress = Pick<AppReach, "factory"> & {
  // None where everybody may press: a Kobble that is only tried, the tests.
  door: PageDoor | undefined;
};

// Whether this request may press the button at its address.
export function mayPress(
  incoming: IncomingMessage,
  url: URL,
  { factory, door }: AsksToPress,
): boolean {
  const given = incoming.headers[PAGE_HEADER];
  if (typeof given === "string" && given !== "" && (door?.opens(given) ?? true))
    return true;
  return (
    !OWNER_ONLY.test(url.pathname) &&
    fromThisComputer(incoming) &&
    carriesToken(incoming, factory(), OWNER_TOKEN_FILE)
  );
}
