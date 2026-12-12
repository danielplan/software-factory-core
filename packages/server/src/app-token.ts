// The factory's tokens, each made once and kept in the factory folder's
// settings/, which git never sees, readable by its owner only. The app
// token: what another program on this computer shows to use the factory's
// API (app/app-api.ts). The owner token: what the owner's own assistant
// shows to press the page's buttons for them (app/server.ts).

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { dirname, join } from "node:path";

// Where the token is kept, in the factory folder.
export const APP_TOKEN_FILE = "settings/app-token";
export const OWNER_TOKEN_FILE = "settings/owner-token";

// The factory's app token: made the first time (or anew when asked, which
// shuts out every program that had the old one), readable by its owner only.
export function appToken(
  factory: string,
  fresh = false,
  kept = APP_TOKEN_FILE,
): string {
  const file = join(factory, kept);
  if (!fresh && existsSync(file)) return readFileSync(file, "utf8").trim();
  mkdirSync(dirname(file), { recursive: true });
  const token = randomBytes(32).toString("base64url");
  writeFileSync(file, `${token}\n`, { mode: 0o600 });
  return token;
}

// The token as kept now; none before one was made.
function keptToken(factory: string, kept: string): string | null {
  const file = join(factory, kept);
  if (!existsSync(file)) return null;
  const token = readFileSync(file, "utf8").trim();
  return token === "" ? null : token;
}

// Whether the request carries the kept token; compared in constant time.
export function carriesToken(
  incoming: IncomingMessage,
  factory: string,
  file = APP_TOKEN_FILE,
): boolean {
  const kept = keptToken(factory, file);
  const given = /^Bearer (.+)$/.exec(incoming.headers.authorization ?? "")?.[1];
  if (kept === null || given === undefined) return false;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(given), digest(kept));
}
