// This computer's own keys, each made once and kept in the owner's home
// folder, readable by the owner only: the network's (reach.ts) and the
// page's (page-door.ts). The same every start, so who was let in stays in.

import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function keptKey(name: string, home: string): string {
  const folder = join(home, ".kobble");
  const file = join(folder, name);
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  mkdirSync(folder, { recursive: true });
  const key = randomBytes(18).toString("base64url");
  writeFileSync(file, key, { mode: 0o600 });
  return key;
}

// Compared in constant time; an empty key is nobody's.
export function same(given: string, key: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return key.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
