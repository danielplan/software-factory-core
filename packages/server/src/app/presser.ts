// Who may press the page's buttons: the factory's own page (PAGE_HEADER),
// so another web page cannot; and the owner's own assistant on this
// computer, with the owner token (decision 0072), except the releases,
// which go out to every factory and stay the owner's own press on the page.

import type { IncomingMessage } from "node:http";

import { carriesToken, OWNER_TOKEN_FILE } from "../app-token.ts";
import type { AppReach } from "./app-api.ts";
import { fromThisComputer } from "./reach.ts";

export const PAGE_HEADER = "x-software-factory";

const OWNER_ONLY = /^\/api\/(releases|updates\/prepare-release)\b/;

// Whether this request may press the button at its address.
export function mayPress(
  incoming: IncomingMessage,
  url: URL,
  reach: Pick<AppReach, "factory">,
): boolean {
  if (incoming.headers[PAGE_HEADER] === "1") return true;
  return (
    !OWNER_ONLY.test(url.pathname) &&
    fromThisComputer(incoming) &&
    carriesToken(incoming, reach.factory(), OWNER_TOKEN_FILE)
  );
}
