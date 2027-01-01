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

// Something the product needs from outside that only its owner can get (the
// keys of a sign-in with Google, a service's API key, a test account). The
// builder names it here once the product needs it; the factory asks the owner
// for it. A key for the app is kept in the product's own .env, which no agent
// ever reads; a value only for trying is kept outside the project and reaches
// only a card's trial copy (the server's product-keys.ts, trial-values.ts).
const setupNeedShape = z.object({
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
  // "trying": only to try the product, such as a test account.
  for: z.enum(["app", "trying"]).default("app"),
  // False for what is no secret, such as a project's name.
  secret: z.boolean().default(true),
  // How the service's test keys start ("sk_test_"): others are refused.
  testKey: z.string().min(1).optional(),
  // The hosts a trial copy may reach once it is set up ("api.stripe.com").
  reaches: z
    .array(z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "a host's name"))
    .default([]),
});

const setupNeedSchema = setupNeedShape.refine(
  (need) => need.for === "trying" || need.reaches.length === 0,
  { message: "only an entry for trying reaches a service", path: ["reaches"] },
);

// A command that sets test data up in the throwaway test project: a program
// and what it does (`npx shop seed`), with nothing a shell would chain,
// expand or match. The check may run it there without being judged.
const NOT_A_SETUP_PROGRAM =
  /^(env|sh|bash|zsh|cd|git|gh|rm|sudo|curl|pwsh|powershell|cmd)$/i;
const setupCommand = z
  .string()
  .regex(/^[\w@.+/:=-]+( [\w@.+/:=-]+)+$/, "plain words, at least two")
  .refine((line) => {
    const [program = "", first = ""] = line.split(" ");
    return !NOT_A_SETUP_PROGRAM.test(program) && !first.startsWith("-");
  }, "a program that sets data up, and what it is to do");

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
      // The small checks of the whole project (dead code, borders, records,
      // docs): a few seconds each, run by the quick check beside the tests
      // near the change, in the product's folder.
      quick: z.array(z.object({ name: z.string().min(1), command })),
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
  // product that has no command of its own. What its files read by an import
  // or a path is found without it (product-reads.ts). A change there counts as a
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
  // Another product is named as in `copyEnv`: "{port:<id>}", "{address:<id>}".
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
  // How its AI is tried in a working copy: `about` says which AI the copy
  // uses and what it reaches, `how` how to bring it into a situation that
  // shows the feature (what to make first, where to talk to it).
  realAi: z
    .object({
      about: z.string().min(1),
      how: z.string().min(1),
    })
    .optional(),
  // How a card's version is tried by hand ("Try it" on a card in Review).
  // `situation` is a command, run in the product's folder once its copy runs
  // (the stand-ins on, the demo's data), that makes the
  // situation the feature check describes in its finish's `try_it`
  // (`set_up`): it is told that text in FACTORY_TRY_SETUP, the card in
  // FACTORY_TRY_CARD, and each running product's address in
  // FACTORY_URL_<ID> (capitals, "_" for "-"). It may print
  // `FACTORY_OPEN=<path>`, the page to open (the last one counts). `about`
  // says what `set_up` can say, so the check writes it in words the
  // command understands.
  tryIt: z.object({ about: z.string().min(1), situation: command }).optional(),
  // The throwaway test project the feature check gets its test data in: a
  // folder of its own beside the card's copy (`<copy>-demo-<name>`), made
  // for the check and removed after it. `make` is a command run in the
  // product's folder before its copy starts, told the folder in
  // FACTORY_TEST_PROJECT (left out when the product's own start makes it,
  // from the same setting). `about` is told to the check: how a state is made
  // there. `commands` are the setup commands it may run in that folder,
  // each the start of a command.
  testProject: z
    .object({
      name: z
        .string()
        .regex(/^[a-z][a-z0-9-]*$/, "lowercase letters, digits and -")
        .default("check"),
      make: command.optional(),
      about: z.string().min(1),
      commands: z.array(setupCommand).default([]),
    })
    .optional(),
  // For a product whose users get a built version (a page's release build),
  // which can break where its sources work. When a card changes a folder in
  // `when` (from the project's top, or a single file; the product's code when
  // none is named), Try it tries the built version: `env` are settings its
  // copy gets when started for Try it, so that it serves what was built;
  // `check` is a command, run in the product's folder once the copy runs and
  // before Try it looks, that opens the built version without AI and fails
  // with what broke, which goes back to Build. FACTORY_PRODUCTS_BUILT=1 tells
  // it that the copy was started, so what that start built is fresh; else it
  // builds for itself. `about` is told to Try it: how to see a change of its
  // own in the built version.
  tryBuilt: z
    .object({
      when: z.array(z.string().min(1)).min(1).optional(),
      env: z.record(z.string(), z.string()).default({}),
      check: command.optional(),
      about: z.string().min(1).optional(),
    })
    .optional(),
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
