// The factory's app token: what another program on this computer shows to
// use the factory's API (app/app-api.ts). Made once, kept in the factory
// folder's settings/, which git never sees, readable by its owner only.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { dirname, join } from "node:path";

// Where the token is kept, in the factory folder.
export const APP_TOKEN_FILE = "settings/app-token";

// The factory's app token: made the first time (or anew when asked, which
// shuts out every program that had the old one), readable by its owner only.
export function appToken(factory: string, fresh = false): string {
  const file = join(factory, APP_TOKEN_FILE);
  if (!fresh && existsSync(file)) return readFileSync(file, "utf8").trim();
  mkdirSync(dirname(file), { recursive: true });
  const token = randomBytes(32).toString("base64url");
  writeFileSync(file, `${token}\n`, { mode: 0o600 });
  return token;
}

// The token as kept now; none before one was made.
function keptToken(factory: string): string | null {
  const file = join(factory, APP_TOKEN_FILE);
  if (!existsSync(file)) return null;
  const token = readFileSync(file, "utf8").trim();
  return token === "" ? null : token;
}

// Whether the request carries the kept token; compared in constant time.
export function carriesToken(
  incoming: IncomingMessage,
  factory: string,
): boolean {
  const kept = keptToken(factory);
  const given = /^Bearer (.+)$/.exec(incoming.headers.authorization ?? "")?.[1];
  if (kept === null || given === undefined) return false;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(given), digest(kept));
}
