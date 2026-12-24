// Loads a company's factory from its repository: the company file, its
// products, and the extensions and kits it uses, put together.

import { join } from "node:path";

import { COMPANY_FILE, readCompany } from "./company/company.ts";
import {
  assembleFactory,
  type Available,
  type Factory,
} from "./extensions/registry.ts";
import { withTeamExtensions } from "./extensions/team.ts";
import type { Part } from "./parts/part.ts";
import { findProducts } from "./products/find-products.ts";
import type { Product } from "./products/product.ts";
import { moveFormerValues } from "./settings/setting-groups.ts";

// A working copy of the project (copies/workspace.ts): its folder, a folder
// for its own data outside its code (never committed with it), and how far
// its products' ports are moved from the owner's, so both run at once.
export type InCopy = { folder: string; data: string; shift: number };

// The factory, with every problem found; it cannot be loaded at all
// without a readable company file. In a working copy, each product's port
// and extra port is moved by the copy's shift and its copy settings
// (copyEnv) are added.
export function loadFactory(
  root: string,
  available: Available,
  copy?: InCopy,
): Factory | { problem: string } {
  const read = readCompany(join(root, COMPANY_FILE));
  if ("problem" in read) return read;
  const found = findProducts(root);
  const products = copy
    ? found.products.map((product) => movedPort(product, available, copy))
    : found.products;
  const team = withTeamExtensions(root, available);
  const factory = assembleFactory(read.company, products, team.available);
  const parts = copy
    ? factory.parts.map((part) => withCopyEnv(part, products, copy))
    : factory.parts;
  return {
    ...factory,
    parts,
    problems: [...found.problems, ...team.problems, ...factory.problems],
    unknownSettings: read.unknown,
  };
}

// The factory as the server opens it: first, settings that moved to another
// file (the team's, to team.env) leave the one they were saved in before.
export function prepareFactory(
  root: string,
  available: Available,
): Factory | { problem: string } {
  const loaded = loadFactory(root, available);
  if ("problem" in loaded) return loaded;
  const moved = loaded.settings.flatMap((g) => moveFormerValues(g, root));
  return moved.length > 0 ? loadFactory(root, available) : loaded;
}

function movedPort(product: Product, available: Available, copy: InCopy) {
  const port =
    product.port ??
    available.kits.find((kit) => kit.kind === product.kind)?.port;
  const extraPorts =
    product.extraPorts &&
    Object.fromEntries(
      Object.entries(product.extraPorts).map(([setting, usual]) => [
        setting,
        usual + copy.shift,
      ]),
    );
  return {
    ...product,
    ...(port ? { port: port + copy.shift } : {}),
    ...(extraPorts ? { extraPorts } : {}),
  };
}

function withCopyEnv(part: Part, products: Product[], copy: InCopy): Part {
  const env = products.find((product) => product.id === part.id)?.copyEnv;
  const extra = Object.entries(part.extraPorts ?? {});
  if (extra.length === 0 && Object.keys(env ?? {}).length === 0) return part;
  const moved = extra.map(
    ([setting, port]) => [setting, String(port)] as const,
  );
  const filled = Object.entries(env ?? {}).map(
    ([key, value]) =>
      [
        key,
        value.replaceAll("{copy}", copy.folder).replaceAll("{data}", copy.data),
      ] as const,
  );
  return {
    ...part,
    env: { ...part.env, ...Object.fromEntries([...moved, ...filled]) },
  };
}
