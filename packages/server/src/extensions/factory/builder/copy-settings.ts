// What the builder's session is told about the copy's own settings. A copy
// never gets the owner's settings files (decision 0015): it makes its own
// from the examples the project keeps, and a product's copy settings
// (`copyEnv`) come on top. The session gets those too, so a script the
// builder runs (a seed script, a migration) reaches the copy's own database,
// not the owner's; and when a product ignores a settings file the copy has
// no example for, the builder is told, so it never looks for the owner's.

import { existsSync } from "node:fs";
import { join, relative } from "node:path";

import {
  type Available,
  envOf,
  FACTORY_FOLDER,
  loadFactory,
  run,
} from "@software-factory/core";

import { beforeAnswer } from "../../../extension-guides.ts";
import { sessionEnvOf } from "./copy-env.ts";
import { copyParts } from "./copy-servers.ts";

// The products' copy settings as the copy runs them: the copy's folder, its
// data folder and the ports of its own place filled in. Later products' win
// over earlier ones' when two name the same setting.
export function productSettingsOf(
  copy: string,
  available: Available,
): Record<string, string> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return {};
  const parts = copyParts(copy, available);
  const root = join(copy, FACTORY_FOLDER);
  return Object.fromEntries(
    loaded.products.flatMap((product) => {
      const part = parts.find((one) => one.id === product.id);
      const filled = part ? envOf(part, parts, root) : undefined;
      const settings = [
        ...Object.keys(product.extraPorts ?? {}),
        ...Object.keys(product.copyEnv),
      ];
      return settings.flatMap((key) => {
        const value = filled?.[key];
        return value === undefined ? [] : [[key, value] as const];
      });
    }),
  );
}

// What the builder's session is told: the products' copy settings (a
// database address), under the test settings and the copy's place, which win.
export function builderEnvOf(
  copy: string,
  available: Available,
): Record<string, string> {
  return {
    ...productSettingsOf(copy, available),
    ...sessionEnvOf(copy, available),
  };
}

// Whether a product's folder lacks its settings file (.env) and cannot have
// one: git ignores it, so the owner's is never brought and nothing committed
// makes it. The copy makes it from any example the project keeps (.env.example,
// .env.sample, .env.template), so a copy without it has no example.
async function lacksSettings(folder: string): Promise<boolean> {
  if (existsSync(join(folder, ".env"))) return false;
  try {
    await run("git", ["-C", folder, "check-ignore", "--quiet", ".env"]);
    return true;
  } catch {
    return false;
  }
}

// The products whose settings file the copy lacks, as paths in the copy.
async function lackingIn(
  copy: string,
  available: Available,
): Promise<string[]> {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return [];
  const lacking = await Promise.all(
    loaded.products.map(async (product) =>
      (await lacksSettings(product.folder))
        ? [relative(copy, join(product.folder, ".env"))]
        : [],
    ),
  );
  return lacking.flat();
}

// The prompt with a line for each settings file the copy lacks and cannot
// make; unchanged when none.
export async function withMissingSettings(
  prompt: string,
  copy: string,
  available: Available,
): Promise<string> {
  const files = await lackingIn(copy, available);
  if (files.length === 0) return prompt;
  const list = files.map((file) => `- \`${file}\``).join("\n");
  return beforeAnswer(
    prompt,
    `## Settings files this copy lacks

The product ignores these settings files in git, and keeps no example to make them from (\`.env.example\`, \`.env.sample\` or \`.env.template\`). A copy never gets the owner's: the owner's is never brought, so do not look for it and do not read it from elsewhere on this computer.
${list}

What the copy's products need is in your session already (the copy's own ports and database names). Where something is still missing, work with what you have, and on the card's page ask the team to add an example settings file to the product.`,
  );
}
