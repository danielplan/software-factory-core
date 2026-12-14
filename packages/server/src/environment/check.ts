// The environment's own check (decision 0083): is the demo still a real
// product of its kits with realistic records? It runs in the tests of every
// `verify`, so a change that breaks the environment, or a kit change the
// environment did not follow, fails there. Every problem is said in a line,
// with what to do.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  checkKobbleIn,
  findProducts,
  type Kit,
  KobbleStore,
  type Product,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { setupMissing } from "../extensions/explorations/prototype-upkeep.ts";
import { shadowedStarterFiles } from "./make.ts";

// The files of a product the demo may have of its own although its kit's
// starter has them too: its look, its blueprint, its made-up world. Any
// other is a copy that would drift from the kit.
const OWN = [/^BLUEPRINT\.md$/, /^src\/theme\.css$/, /^prototype-world\//];

// Every stage of the board has a card, so every column of the Factory page
// shows something.
const STAGES = ["backlog", "todo", "doing", "review", "done"] as const;

// The custom properties a CSS file sets.
const propertiesOf = (css: string) =>
  [...css.matchAll(/(--[a-z0-9-]{1,40}):/g)].map(([, name]) => name ?? "");

// What is wrong with a product: its kit has a starter, and the product
// follows it.
function productProblems(product: Product, kits: Kit[]): string[] {
  const kit = kits.find((one) => one.kind === product.kind);
  if (!kit?.starter)
    return [`${product.id}: no kit with a starter makes a ${product.kind}.`];
  const problems: string[] = [];
  for (const file of shadowedStarterFiles(product, kits)) {
    if (!OWN.some((own) => own.test(file)))
      problems.push(
        `${product.id}/${file} copies a file of its kit's starter: take it out of the demo, so the product follows the kit.`,
      );
    else if (file.endsWith(".css"))
      problems.push(...lacking(product, kit.starter, file));
  }
  return problems;
}

// The custom properties of the kit's own CSS file the demo's lacks.
function lacking(product: Product, starter: string, file: string): string[] {
  const own = readFileSync(join(product.folder, file), "utf8");
  return propertiesOf(readFileSync(join(starter, file), "utf8"))
    .filter((name) => !own.includes(`${name}:`))
    .map(
      (name) =>
        `${product.id}/${file} lacks ${name}, which the kit's theme has: add it, so the product looks as the kit's pages expect.`,
    );
}

// What is wrong with the board: a stage with no card.
function boardProblems(factory: string): string[] {
  const cards = existsSync(join(factory, "kobble"))
    ? new KobbleStore(factory).all("cards")
    : [];
  return STAGES.filter(
    (stage) => !cards.some((card) => card.stage === stage),
  ).map((stage) => `The board has no card in ${stage}: every stage has one.`);
}

export function checkEnvironment(
  demo: string,
  kits: Kit[] = allKits,
): string[] {
  const factory = join(demo, "factory");
  const { products, problems } = findProducts(factory);
  const missing = setupMissing(factory);
  return [
    ...problems,
    ...products.flatMap((product) => productProblems(product, kits)),
    ...checkKobbleIn(factory).problems,
    ...boardProblems(factory),
    ...(missing ? [missing] : []),
  ];
}
