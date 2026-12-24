// Puts a company's factory together: its products, the extensions and kits
// it uses, and what they add (parts, settings, the agents' guides), with
// everything that does not fit said in plain words before anything starts.

import { builderSettings } from "../agents/builder-settings.ts";
import { computerSettings } from "../agents/computer-name.ts";
import { modelSettings } from "../agents/model-setting.ts";
import {
  updateSettings,
  usageFolderSettings,
  usageSettings,
} from "../agents/usage-settings.ts";
import type { Company } from "../company/company.ts";
import { withBackendAddress } from "../parts/addresses.ts";
import { checkParts, inStartOrder, type Part } from "../parts/part.ts";
import type { Product } from "../products/product.ts";
import { checkGroups, type SettingGroup } from "../settings/setting-groups.ts";
import type { Extension, Guide, Kit } from "./extension.ts";
import { slotsOf } from "./slots.ts";
import { ownExtensionsSettings } from "./team.ts";

// What the core knows about: every extension and kit installed. An app that
// embeds the factory may say which extensions run (`only`, by id), whatever
// the company file says; the ones always needed run anyway.
export type Available = {
  extensions: Extension[];
  kits: Kit[];
  only?: string[];
};

// A product with its kit's usual commands filled in where it says nothing.
export type KnownProduct = Product & { kit: string };

export type Factory = {
  company: Company;
  products: KnownProduct[];
  extensions: Extension[];
  kits: Kit[];
  parts: Part[];
  settings: SettingGroup[];
  guides: Guide[];
  problems: string[];
  // Settings in factory.json this Kobble does not know, by full name
  // ("prototype.situations"): a warning, not a problem; the rest works.
  unknownSettings: string[];
};

export function assembleFactory(
  company: Company,
  products: Product[],
  available: Available,
): Factory {
  const problems: string[] = [...twiceNamed(available)];
  const extensions = chosenExtensions(company, available, problems);
  const tracker = company.tracker;
  if (
    tracker !== "none" &&
    !extensions.some((e) => e.tracker && e.id === tracker)
  )
    problems.push(
      `work is tracked in "${tracker}", but no add-on that is on tracks work there`,
    );
  const kits = chosenKits(company, available, problems);
  const known = products.flatMap((product) => {
    const kit = kits.find((k) => k.kind === product.kind);
    if (kit) return [withKit(product, kit)];
    problems.push(
      `"${product.id}" is a ${product.kind}, but the company uses no kit for that kind`,
    );
    return [];
  });
  problems.push(...dependencyProblems(known));
  const parts = allParts(known, kits, extensions);
  const settings = [
    modelSettings,
    builderSettings,
    computerSettings,
    usageSettings,
    usageFolderSettings,
    updateSettings,
    ownExtensionsSettings,
    ...extensions.flatMap((extension) => extension.settings),
  ];
  problems.push(
    ...checkParts(parts),
    ...checkGroups(
      settings,
      parts.map((part) => part.id),
    ),
  );
  const guides = [
    ...extensions.flatMap((extension) => extension.guides),
    ...kits.flatMap((kit) => kit.guides),
  ];
  return {
    company,
    products: known,
    extensions,
    kits,
    parts,
    settings,
    guides,
    problems,
    unknownSettings: [],
  };
}

// The core extensions, unless the company switched one off, then the
// add-ons it named.
function chosenExtensions(
  company: Company,
  available: Available,
  problems: string[],
): Extension[] {
  const named = (id: string) => available.extensions.some((e) => e.id === id);
  const { only } = available;
  for (const id of only ?? [...company.extensions, ...company.without])
    if (!named(id)) problems.push(`there is no extension "${id}"`);
  const byCompany = (extension: Extension) =>
    extension.core
      ? !company.without.includes(extension.id)
      : company.extensions.includes(extension.id);
  const chosen = available.extensions.filter((extension) =>
    only
      ? extension.always || only.includes(extension.id)
      : byCompany(extension),
  );
  problems.push(...extensionProblems(available.extensions, chosen, company));
  return chosen;
}

const SLOT_WORDS = {
  code: "where the code lives",
  tasks: "where the tasks are kept",
};

// An extension whose needs are not installed, or that is always needed and
// was removed: the factory does not start, and says why.
function extensionProblems(
  all: Extension[],
  chosen: Extension[],
  company: Company,
): string[] {
  const nameOf = (id: string) => all.find((e) => e.id === id)?.name ?? id;
  const unfilled = slotsOf(all, company).filter((s) => s.fillers.length === 0);
  return [
    ...all
      .filter((e) => e.always && company.without.includes(e.id))
      .map((e) => `${e.name} is always needed, so it cannot be removed`),
    ...chosen.flatMap((extension) =>
      unfilled
        .filter((one) => extension.slots.includes(one.slot))
        .map(
          (one) =>
            `${extension.name} uses ${SLOT_WORDS[one.slot]}, but nothing fills it`,
        ),
    ),
    ...chosen.flatMap((extension) =>
      extension.needs
        .filter((id) => !chosen.some((e) => e.id === id))
        .map(
          (id) =>
            `${extension.name} needs ${nameOf(id)}, which is not installed`,
        ),
    ),
  ];
}

// Two extensions or two kits with one id: which one is meant cannot be told.
function twiceNamed(available: Available): string[] {
  const twice = (ids: string[]) => [
    ...new Set(ids.filter((id, at) => ids.indexOf(id) !== at)),
  ];
  return [
    ...twice(available.extensions.map((e) => e.id)).map(
      (id) => `there are two extensions "${id}"`,
    ),
    ...twice(available.kits.map((k) => k.id)).map(
      (id) => `there are two kits "${id}"`,
    ),
  ];
}

function chosenKits(
  company: Company,
  available: Available,
  problems: string[],
): Kit[] {
  return company.kits.flatMap((id) => {
    const kit = available.kits.find((k) => k.id === id);
    if (kit) return [kit];
    problems.push(`there is no kit "${id}"`);
    return [];
  });
}

function withKit(product: Product, kit: Kit): KnownProduct {
  return {
    ...product,
    kit: kit.id,
    commands: { ...kit.commands, ...product.commands },
  };
}

// The products' parts and the extensions' parts, each knowing the backend
// it needs. Products are found in folder order: their parts go after what
// they need.
function allParts(
  products: KnownProduct[],
  kits: Kit[],
  extensions: Extension[],
): Part[] {
  return inStartOrder(
    withBackendAddress([
      ...products.flatMap((product) => partsOf(product, kits)),
      ...extensions.flatMap((extension) => extension.parts),
    ]),
  );
}

function partsOf(product: KnownProduct, kits: Kit[]): Part[] {
  const parts =
    kits.find((kit) => kit.id === product.kit)?.partsFor(product) ?? [];
  const { extraPorts } = product;
  if (!extraPorts) return parts;
  return parts.map((part) =>
    part.id === product.id ? { ...part, extraPorts } : part,
  );
}

function dependencyProblems(products: KnownProduct[]): string[] {
  const ids = new Set(products.map((product) => product.id));
  return products.flatMap((product) =>
    product.dependsOn
      .filter((id) => !ids.has(id))
      .map(
        (id) =>
          `"${product.id}" needs "${id}", which is not one of the products`,
      ),
  );
}
