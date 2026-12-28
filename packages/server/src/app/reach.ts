// Who may reach the factory. Always this computer, by its own name (so
// another web page cannot, through a name of its own). Unless started with
// `--local`, also the owner's other devices on the local network (an iPad):
// each once it opened the address the factory printed or showed as a QR code,
// whose key it then keeps as a cookie. A
// device without the key gets nothing, since the factory runs agents with
// this computer's rights.

import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";

import { type Route, send } from "../http.ts";
import { lanAddress } from "../lan-address.ts";
import { qrOf } from "../qr.ts";
import { keptKey, same } from "./kept-key.ts";
import type { PageDoor } from "./page-door.ts";

export type Reach = {
  // Whether other devices on the local network may reach it too.
  lan: boolean;
  // What they show to be let in.
  key: string;
  // Which browsers may press the page's buttons; none: every one.
  door?: PageDoor;
};

export const THIS_COMPUTER: Reach = { lan: false, key: "" };

const HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const LOOPBACK = new Set(["127.0.0.1", "::1"]);
const COOKIE = "kobble-key";
const YEAR = 60 * 60 * 24 * 365;

// Whether the request may go on; when not, it has been answered (turned
// away, or let in with its key kept and sent on without it).
// Whether the request comes from this computer, by its own name.
export function fromThisComputer(incoming: IncomingMessage): boolean {
  const host = (incoming.headers.host ?? "").replace(/:\d+$/, "");
  const from = (incoming.socket.remoteAddress ?? "").replace(/^::ffff:/, "");
  return LOOPBACK.has(from) && HOSTS.has(host);
}

// A device's own answer (a phone running a prototype) checks a code of its
// own instead, when devices are let in (plugs/extension.ts, Answer).
export function admit(
  incoming: IncomingMessage,
  response: ServerResponse,
  url: URL,
  reach: Reach,
  ownCode = false,
): boolean {
  if (fromThisComputer(incoming) || (ownCode && reach.lan)) return true;
  const from = (incoming.socket.remoteAddress ?? "").replace(/^::ffff:/, "");
  if (!reach.lan || LOOPBACK.has(from)) {
    send(response, 403, { error: "Not here." });
    return false;
  }
  const given = url.searchParams.get("key");
  if (given !== null && same(given, reach.key)) {
    url.searchParams.delete("key");
    response.writeHead(302, {
      location: `${url.pathname}${url.search}`,
      "set-cookie": `${COOKIE}=${reach.key}; Path=/; Max-Age=${String(YEAR)}; HttpOnly; SameSite=Strict`,
    });
    response.end();
    return false;
  }
  if (same(cookieOf(incoming) ?? "", reach.key)) return true;
  send(response, 403, {
    error: "Open the address the factory printed when it started.",
  });
  return false;
}

function cookieOf(incoming: IncomingMessage): string | null {
  for (const part of (incoming.headers.cookie ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === COOKIE && value) return value;
  }
  return null;
}

// This computer's key for its devices, the same every start (so a device
// stays let in): made once, kept in the owner's home folder.
export const lanKey = (home = homedir()): string => keptKey("lan-key", home);

// The address another device opens once, with the key: on this computer's
// first address on the local network. None without --lan or a network.
export function deviceAddress(reach: Reach, port: number): string | null {
  const lan = lanAddress();
  if (!reach.lan || !lan) return null;
  return `http://${lan}:${String(port)}/?key=${reach.key}`;
}

// Prototypes may be opened on the owner's phone when the factory lets its
// devices in: their start commands are told this computer's address on the
// network in FACTORY_LAN_HOST, so they listen there too and say where
// (FACTORY_PHONE_URL=…). With --local, or without a network, they are not
// told, and stay on this computer.
export function tellPrototypesTheNetwork(reach: Reach): void {
  const host = reach.lan ? lanAddress() : null;
  if (host) process.env.FACTORY_LAN_HOST = host;
  else delete process.env.FACTORY_LAN_HOST;
}

// Where the owner's other devices open it, as the sidebar shows it: the
// address and its QR code (none without a network or with --local).
// The factory's prototypes are told the same (tellPrototypesTheNetwork).
export function lanRoutes(reach: Reach, port: number): Record<string, Route> {
  tellPrototypesTheNetwork(reach);
  return {
    "GET /api/lan": () => {
      const address = deviceAddress(reach, port);
      return { address, qr: address ? qrOf(address) : null };
    },
  };
}
