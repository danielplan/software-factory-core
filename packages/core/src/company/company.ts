// The company file (factory.json, at the root of the company's factory
// folder, on this computer): the company's name, which extensions and kits
// its factory uses, where its work is tracked, and where its products are.
// Each product describes itself next to its code (product.json, BLUEPRINT.md);
// what the company knows is in the project's docs/; the factory folder keeps
// the history (runs/).

import { readFileSync } from "node:fs";

import { z } from "zod";

import { messageOf } from "../products/product.ts";

const id = z.string().regex(/^[a-z][a-z0-9-]*$/);

export const companySchema = z.object({
  name: z.string().min(1),
  // What the company does, in a sentence or two.
  about: z.string().default(""),
  // Where its work is tracked: the id of an add-on that tracks work (a
  // GitHub board, Jira Cloud), or "none" while no board is chosen yet (the
  // factory then asks for one). Which board is in the factory's board.json.
  tracker: id.default("none"),
  // The add-ons the factory uses, by id; the core extensions are on anyway.
  extensions: z.array(id).default([]),
  // Core extensions the company switches off.
  without: z.array(id).default([]),
  // The kits, one per kind of product the company has.
  kits: z.array(id).default([]),
  // The core's version the factory is on (version.ts); none: the first.
  core: z.string().optional(),
  // The products' folders, from the project's root ("apps/web"): each has its
  // product.json and BLUEPRINT.md. None: a factory from before 0.6.0, whose
  // products are described in its own products/ folder.
  products: z.array(z.string().min(1)).optional(),
  // How the project runs a card's prototype in its own copy of the code. The
  // core makes the copy and keeps track of it (`software-factory prototype`);
  // these commands, run in the copy, start and stop what the project needs
  // (its servers, its database, made-up data). None: the copy is made, and
  // the project's own commands are not run.
  prototype: z
    .object({
      start: z.string().min(1),
      // Who worked the start out: "tinker" when the maker did, while making
      // the first prototype, and works it out again when it stops working.
      // None: the team wrote it, and nobody changes it.
      by: z.literal("tinker").optional(),
      stop: z.string().min(1).optional(),
      remove: z.string().min(1).optional(),
      // Starts the prototype again from a fresh demo, like `start` (it also
      // prints FACTORY_URL=…), with its data made again: Start over on the
      // prototype stops it and runs this in its place. None: no Start over.
      reset: z.string().min(1).optional(),
      // Where the project keeps the demo every prototype starts from, from
      // the project's root ("scripts/prototype-plans", "examples/acme"): its
      // parts set up, made-up data, a made-up person signed in. The start
      // command reads it; Doodle adds to it what a prototype needs and the
      // demo lacks, so the build carries it and the next prototype has it.
      demo: z.string().min(1).optional(),
      // The situations a product with its own demo (no `world` folder in its
      // product.json) offers its prototype, by key and name ("first-visit",
      // "A first visit"): the board's situation switch lists them, the first
      // is the one a prototype starts in. Switching runs `reset` with
      // FACTORY_SITUATION=<key>, which makes the data for that situation.
      // None: no switch (unless a product names a world).
      situations: z
        .array(
          z.strictObject({
            key: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
            name: z.string().min(1),
          }),
        )
        .min(1)
        .optional(),
    })
    .refine((prototype) => !prototype.situations || prototype.reset, {
      message:
        "prototype.situations needs prototype.reset: switching a situation runs it, with FACTORY_SITUATION=<key>.",
      path: ["situations"],
    })
    .refine(
      ({ situations }) =>
        new Set(situations?.map((one) => one.key)).size ===
        (situations?.length ?? 0),
      {
        message: "prototype.situations names a key twice.",
        path: ["situations"],
      },
    )
    .optional(),
  // The product's design pages, from the project's root: where its
  // components, colours, words and layouts are described, and the style
  // files whose CSS variables are its design tokens. Doodle reads them each
  // turn, so a drawing looks like the product. None: the usual places
  // (docs/**/design*, ui/, brand/) are looked in; an empty list says there
  // are none (setup/design-pages.ts).
  design: z.array(z.string().min(1)).optional(),
  // The project's own hooks around a release, each one command run through
  // the shell (factory-hooks.ts in the server). `release.after`: once a
  // release is made on the Releases page, in a clean copy of the code at its
  // tag, told FACTORY_VERSION, FACTORY_TAG and FACTORY_PROJECT (the core
  // publishes its package; a product could deploy). `upgrade.after`: in
  // Kobble's own upgrade's copy, after `software-factory upgrade` and before
  // the commit, told FACTORY_UPGRADE_FROM and FACTORY_UPGRADE_TO; what it
  // changes is committed with the upgrade (a team whose git hooks ask for a
  // change-log row writes it). None: nothing more is run.
  release: z.object({ after: z.string().min(1).optional() }).optional(),
  upgrade: z.object({ after: z.string().min(1).optional() }).optional(),
  // The factory under the company's own names (white label): what the
  // factory is called in the tab and the sidebar ("Acme Factory"; none:
  // "<name> (Kobble)"), and the kobold's name (none: Kobble's own). Its
  // look (colours, fonts, logo) is in factory/theme.css.
  brand: z
    .object({
      factory: z.string().min(1).optional(),
      kobold: z.string().min(1).optional(),
    })
    .optional(),
});

export type Company = z.infer<typeof companySchema>;

export const COMPANY_FILE = "factory.json";

// The company file, or why it cannot be read. `unknown` names, in full
// ("prototype.situations"), each setting in the file this Kobble does not know:
// the schema drops it without a word, so a team on an older Kobble than its
// file was written for (or one that misspelt a name) is told.
export function readCompany(
  file: string,
): { company: Company; unknown: string[] } | { problem: string } {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    return { problem: `${file} cannot be read: ${messageOf(error)}` };
  }
  const parsed = companySchema.safeParse(data);
  return parsed.success
    ? { company: parsed.data, unknown: droppedKeys(data, parsed.data, "") }
    : { problem: `${file}: ${z.prettifyError(parsed.error)}` };
}

// The names in what was written that are not in what the schema kept.
function droppedKeys(written: unknown, kept: unknown, path: string): string[] {
  if (Array.isArray(written))
    return written.flatMap((one, index) =>
      droppedKeys(one, Array.isArray(kept) ? kept[index] : undefined, path),
    );
  if (typeof written !== "object" || written === null) return [];
  const keptObject = (
    typeof kept === "object" && kept !== null ? kept : {}
  ) as Record<string, unknown>;
  return Object.entries(written).flatMap(([key, value]) => {
    const name = path ? `${path}.${key}` : key;
    return key in keptObject
      ? droppedKeys(value, keptObject[key], name)
      : [name];
  });
}
