// The settings a product gets in its copy, added to its parts' own: its
// stand-ins, its copy settings, what it is tried built with.

import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";

import type { Part, Product } from "@software-factory/core";

// The products' stand-in settings added to their parts' own ("{copy}" is
// the copy's folder).
export function withStandIns(
  parts: Part[],
  products: Pick<Product, "id" | "standIns">[],
  copy: string,
): Part[] {
  return withEnv(
    parts,
    copy,
    (id) => products.find((one) => one.id === id)?.standIns?.env,
  );
}

// The products' copy settings (`copyEnv`) added to their parts' own, as
// a working copy runs them: "{port:<id>}" (the launcher fills it in with
// that product's port in the copy) points one product at another's, so
// a copy's page talks to its own server, not to one on the usual port.
export function withCopyEnv(
  parts: Part[],
  products: Pick<Product, "id" | "copyEnv">[],
  copy: string,
): Part[] {
  return withEnv(
    parts,
    copy,
    (id) => products.find((one) => one.id === id)?.copyEnv,
  );
}

export function withEnv(
  parts: Part[],
  copy: string,
  envOf: (id: string) => Record<string, string> | undefined,
): Part[] {
  return parts.map((part) => {
    const env = envOf(part.id);
    if (!env || Object.keys(env).length === 0) return part;
    // A product makes its own folders inside "{data}", not the folder
    // itself (Coval's database could not start, 14 Dec): made here.
    if (Object.values(env).some((value) => value.includes("{data}")))
      mkdirSync(dataOf(copy), { recursive: true });
    const filled = Object.fromEntries(
      Object.entries(env).map(([key, value]) => [
        key,
        value.replaceAll("{copy}", copy).replaceAll("{data}", dataOf(copy)),
      ]),
    );
    return { ...part, env: { ...part.env, ...filled } };
  });
}

// The copy's own data ("{data}": a product's database files), beside the
// copy rather than in it, so its data is never committed with the work.
const dataOf = (copy: string) => `${copy}-data`;

// What a check's products are started with besides: the same fixture for a
// restart within it (a later check starts fresh), and what each is given.
export function withCheckEnv(
  parts: Part[],
  movable: (part: Part) => boolean,
  more: (product: string) => Record<string, string>,
): Part[] {
  const fixture = randomUUID();
  return parts.map((part) =>
    movable(part)
      ? {
          ...part,
          env: {
            ...part.env,
            ...more(part.id),
            FACTORY_CHECK_FIXTURE: fixture,
          },
        }
      : part,
  );
}
