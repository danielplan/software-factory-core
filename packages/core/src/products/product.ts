// A product: one of the company's apps or services, which the factory works
// on. Each is described in a product.json next to its code (listed in the
// company file), so the factory knows it without the core naming it: its
// kind (which picks the kit that knows how to start, check and prototype it),
// who uses it, and its commands. Its promises and structure are in the
// BLUEPRINT.md next to it.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { z } from "zod";

import { PART_TYPES } from "../parts/part.ts";
import { SCREENS } from "./screens.ts";
import { verifySchema } from "./verify-parts.ts";

const command = z.string().min(1);

// A key the product needs from outside that only its owner can get (the
// keys of a sign-in with Google, a service's API key). The builder names it
// here once the product needs it; the factory asks the owner for it and
// keeps it in the product's own .env, which no agent ever reads
// (the server's product-keys.ts).
const setupNeedSchema = z.object({
  // The setting the product reads ("GOOGLE_CLIENT_ID").
  key: z.string().regex(/^[A-Z][A-Z0-9_]*$/, "capitals, digits and _"),
  // What people call it ("Google sign-in: client ID").
  name: z.string().min(1),
  // What it is for, in a sentence.
  why: z.string().min(1),
  // How the owner gets it, one plain step each.
  steps: z.array(z.string().min(1)).min(1),
  // The page where it is made, when there is one.
  link: z.url().optional(),
  // The card that needed it.
  card: z.number().int().positive().optional(),
});

export const productSchema = z.object({
  // Short and stable: used in branches, addresses and ids ("shop-app").
  id: z.string().regex(/^[a-z][a-z0-9-]*$/, "lowercase letters, digits and -"),
  // What people call it ("Shop").
  name: z.string().min(1),
  // The kind of product, which a kit knows ("expo-app", "react-web-app").
  kind: z.string().regex(/^[a-z][a-z0-9-]*$/),
  // Where its code is: a folder, from this file's folder or absolute; the
  // file's own folder when it sits next to the code (from 0.6.0 on).
  code: z.string().min(1).default("."),
  // What it is for, in a sentence (empty until someone says).
  about: z.string().default(""),
  // Who uses it, in the company's words: the coach picks the product for a
  // screen from who uses that screen.
  users: z
    .array(z.object({ who: z.string().min(1), does: z.string().min(1) }))
    .default([]),
  // What type of part it is on the System map (screen, backend, data or
  // outside, PART_TYPES), when its kit cannot tell or tells it wrong.
  type: z.enum(PART_TYPES).optional(),
  // Where it answers while it runs on this computer, when it answers at all.
  port: z.number().int().min(1024).max(65535).optional(),
  // Other ports it uses besides `port`, each by the setting that tells it
  // which one, with the usual number: `{ "METRICS_PORT": 9100 }`. A working
  // copy gives each one a number of its own, so two copies never meet on it.
  extraPorts: z
    .record(
      z.string().regex(/^[A-Z][A-Z0-9_]*$/, "capitals, digits and _"),
      z.number().int().positive().max(65_535),
    )
    .optional(),
  // The local path that answers when a running service is ready.
  health: z
    .string()
    .regex(/^\/(?!\/)/)
    .optional(),
  // The commands the factory runs in the product's folder; a kit gives the
  // usual ones for its kind, the product says only what differs.
  commands: z
    .object({
      // One command, or named parts that run side by side (verify-parts.ts).
      verify: verifySchema,
      // Checks again after a round with red checks: only what failed last
      // time (a test tool's --last-failed), so a fix does not run the whole
      // suite again. The verify command when there is none.
      recheck: command,
      // Runs one test file alone, its full path where `{file}` stands: when a
      // test fails in a file a card did not change, the factory runs that
      // file again before it calls the check red.
      testFile: command,
      // Makes the copy ready to check, run in the product's folder after
      // each sync and on a fresh copy, once for each version of its code
      // (the shared package's build, say). A shared package of the
      // package kit with a build script is built when none is given.
      prepare: command,
      start: command,
      prototype: command,
      prototypeLive: command,
      // Checks the world's situations against the product's own schema
      // (software-factory check runs it).
      checkWorld: command,
    })
    .partial()
    .default({}),
  // Other folders of the project, from its top, whose change this product's
  // verify command also checks: the shared packages it builds on, or a
  // product that has no command of its own. A change there counts as a
  // change to this product, so its checks run before a pull request and
  // before a push.
  alsoChecks: z.array(z.string().min(1)).optional(),
  // Its made-up world: a folder of situations (<key>.json), from its code's
  // folder, that explorations' prototypes start their shared world from
  // (kobble/situations.ts).
  world: z.string().min(1).optional(),
  // The screen its prototypes are seen on, when it differs from its kit's
  // (a phone or a computer, decision 0038).
  screen: z.enum(SCREENS).optional(),
  // The products it needs running (a phone app needs its backend).
  dependsOn: z.array(z.string()).default([]),
  // Settings it gets in a working copy of the factory, so a copy runs on
  // its own ports and with its own data, beside the owner's: "{port:<id>}"
  // is that product's port in the copy, "{copy}" the copy's folder, "{data}"
  // a folder for its own data outside its code (a database's files).
  copyEnv: z.record(z.string(), z.string()).default({}),
  // Settings its checks and the builder's own commands get in a working
  // copy, so copies testing at the same time never share a test port or a
  // test database: "{port}" is the first of the hundred ports only that copy
  // uses ("{port+1}" the next), "{number}" the copy's number on this
  // computer, "{copy}" its folder (for example
  // `{ "E2E_PORT": "{port}", "TEST_DATABASE": "shop-test-{number}" }`).
  checkEnv: z.record(z.string(), z.string()).default({}),
  // Stand-ins for what it cannot reach in a working copy (an AI service's
  // answer, the code host): `env` are the settings that switch them on,
  // "{copy}" (the copy's folder) filled in; `about` says what they
  // stand in for and how they answer, so the feature check knows what it
  // sees. The factory adds the settings only when it starts the product for
  // Implement or the feature check, never for the owner's app or a command
  // an agent runs itself.
  // `signIn` is a made-up login (a user and a password the product declares,
  // never a real account): the product makes that user itself when its
  // stand-in settings are on, and the check's agent signs in with it on the
  // product's real sign-in page, so a feature behind sign-in is checked in
  // full instead of limited.
  standIns: z
    .object({
      about: z.string().min(1),
      env: z.record(z.string(), z.string()).default({}),
      signIn: z
        .object({ user: z.string().min(1), password: z.string().min(1) })
        .optional(),
    })
    .optional(),
  // The real AI can be had in its working copy without a key of its own
  // (the computer's signed-in `claude`): `about` says which AI the copy
  // uses and what it reaches, `how` how to bring it into a situation that
  // shows the feature (what to make first, where to talk to it). The AI is
  // made up in a copy unless how it behaves is what is tried: then it is
  // switched on for that one copy (decision 0993).
  realAi: z
    .object({
      about: z.string().min(1),
      how: z.string().min(1),
    })
    .optional(),
  // How a card's version is tried by hand ("Try it" on a card in Review).
  // `situation` is a command, run in the product's folder once its copy runs
  // (the stand-ins and the real AI on, the demo's data), that makes the
  // situation the feature check describes in its finish's `try_it`
  // (`set_up`): it is told that text in FACTORY_TRY_SETUP, the card in
  // FACTORY_TRY_CARD, and each running product's address in
  // FACTORY_URL_<ID> (capitals, "_" for "-"). It may print
  // `FACTORY_OPEN=<path>`, the page to open (the last one counts). `about`
  // says what `set_up` can say, so the check writes it in words the
  // command understands.
  tryIt: z.object({ about: z.string().min(1), situation: command }).optional(),
  // The keys it needs from its owner (setupNeedSchema).
  setup: z.array(setupNeedSchema).default([]),
});

export type ProductFile = z.infer<typeof productSchema>;
// A product as it is given, before the defaults are filled in.
export type ProductInput = z.input<typeof productSchema>;

// A product as the factory knows it: its description, the folder of its code
// and the folder its description is in.
export type Product = ProductFile & { folder: string; home: string };

// The product described in this product.json, or why it cannot be read.
export function readProduct(
  file: string,
): { product: Product } | { problem: string } {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    return { problem: `${file} cannot be read: ${messageOf(error)}` };
  }
  const parsed = productSchema.safeParse(data);
  if (!parsed.success)
    return { problem: `${file}: ${z.prettifyError(parsed.error)}` };
  const home = dirname(file);
  return {
    product: { ...parsed.data, folder: resolve(home, parsed.data.code), home },
  };
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
