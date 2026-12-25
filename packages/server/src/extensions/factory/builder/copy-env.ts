// Each working copy's own place on this computer, so the checks and the
// builder in one copy never meet another copy's test servers and test data
// (several cards are built at once, and factories run side by side). The
// factory tells every check and builder session in a copy which place it
// is in: FACTORY_COPY (the copy's folder), FACTORY_COPY_NUMBER (1, 2 …, no
// other copy on this computer has it) and FACTORY_PORT (the first of a
// hundred ports only this copy uses). A product's `checkEnv` (product.json)
// turns them into the settings its own tests read: "{port}", "{port+1}" …,
// "{number}" and "{copy}". Browser tests that read E2E_PORT (the React web
// app starter's playwright.config.ts) get "{port}" without one. The owner's
// own checkout gets none of these, so it keeps the product's defaults.
//
// A place is a file in the computer's temporary folder holding the copy's
// folder; it stays the copy's while that folder is there, so the same copy
// keeps the same ports and test data from card to card.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  type Product,
} from "@software-factory/core";
import { TRIAL_ENV } from "../../../feedback/trial-board.ts";

// The tests keep their places in a folder of their own
// (KOBBLE_COPY_PLACES, scripts/test-setup.mjs): their copies, left in the
// temporary folder, would otherwise hold this computer's places and leave
// a real factory without any.
const placesFolder = () =>
  process.env.KOBBLE_COPY_PLACES ?? join(tmpdir(), "kobble-copy-places");
const FIRST_PORT = 20_000;
export const PORTS_EACH = 100;
// Up to port 32,000: above it, Linux hands ports out to programs by itself.
const MOST = 120;

export type CopyPlace = { number: number; port: number };

// The copy's place, taken the first time it is asked for; none when every
// place is held. A place whose copy is gone is free again, and so is one a
// copy in the temporary folder holds when a real copy (outside it) asks:
// test copies left there took all 120 places on one computer, and Kobble's
// own copies then started on the usual ports, one checked against another
// copy's server.
export function placeOf(
  copy: string,
  folder = placesFolder(),
): CopyPlace | null {
  mkdirSync(folder, { recursive: true });
  const held = new Map(
    readdirSync(folder).map((name) => [name, holderOf(join(folder, name))]),
  );
  for (const [name, holder] of held)
    if (holder === copy) return numbered(Number(name));
  for (let number = 1; number <= MOST; number++) {
    const holder = held.get(String(number));
    if (!isFree(holder, copy)) continue;
    const file = join(folder, String(number));
    if (holder !== undefined) rmSync(file, { force: true });
    try {
      writeFileSync(file, copy, { flag: "wx" });
      return numbered(number);
    } catch {
      // Taken by another factory at the same moment: the next one.
    }
  }
  return null;
}

// An empty file is a place being taken right now.
function isFree(holder: string | undefined, copy: string): boolean {
  if (holder === undefined) return true;
  if (holder === "") return false;
  if (!existsSync(holder)) return true;
  return inTemporary(holder) && !inTemporary(copy);
}

const inTemporary = (folder: string) =>
  folder.startsWith(join(tmpdir(), "/")) ||
  folder.startsWith(join(realpathOr(tmpdir()), "/"));

function realpathOr(folder: string): string {
  try {
    return realpathSync(folder);
  } catch {
    return folder;
  }
}

function holderOf(file: string): string {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function numbered(number: number): CopyPlace {
  return { number, port: FIRST_PORT + (number - 1) * PORTS_EACH };
}

// What the factory tells a check or a session in the copy: its place, and
// the products' settings filled in from it (later products' over earlier
// ones' when two name the same setting).
export function envOfCopy(
  copy: string,
  checkEnvs: Record<string, string>[] = [],
  folder?: string,
): Record<string, string> {
  const place = placeOf(copy, folder);
  // A Kobble started in a copy never reads the owner's list of projects, and
  // sends no feedback to the real board.
  const own = {
    FACTORY_COPY: copy,
    SOFTWARE_FACTORY_HOME: `${copy}-home`,
    ...TRIAL_ENV,
  };
  if (!place) return own;
  const filled = checkEnvs.flatMap((env) =>
    Object.entries(env).map(([key, value]): [string, string] => [
      key,
      filledIn(value, copy, place),
    ]),
  );
  return {
    ...own,
    FACTORY_COPY_NUMBER: String(place.number),
    FACTORY_PORT: String(place.port),
    ...Object.fromEntries(filled),
  };
}

function filledIn(value: string, copy: string, place: CopyPlace): string {
  return value
    .replaceAll(/\{port(?:\+(\d+))?\}/g, (_, more?: string) =>
      String(place.port + Math.min(Number(more ?? 0), PORTS_EACH - 1)),
    )
    .replaceAll("{number}", String(place.number))
    .replaceAll("{copy}", copy);
}

// What the builder's session in the copy is told: the copy's place and
// every product's settings, for the tests it runs itself.
export function sessionEnvOf(
  copy: string,
  available: Available,
): Record<string, string> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  const products = "problem" in loaded ? [] : loaded.products;
  return envOfCopy(copy, products.map(checkEnvOf));
}

// A product's settings for checks in a copy: its own `checkEnv`, and
// E2E_PORT when its browser tests read it.
export function checkEnvOf(
  product: Pick<Product, "folder" | "checkEnv">,
): Record<string, string> {
  const config = join(product.folder, "playwright.config.ts");
  const e2e =
    existsSync(config) && readFileSync(config, "utf8").includes("E2E_PORT");
  return e2e ? { E2E_PORT: "{port}", ...product.checkEnv } : product.checkEnv;
}
