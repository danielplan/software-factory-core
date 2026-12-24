import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

import { pretendClaude } from "./pretend-claude.ts";
import { kobbleStage } from "./stage.ts";

// A factory with Acme's records and its Orders service, whose world is
// three situations, for the tests of the made-up world.

export const ACME = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "examples",
  "acme",
);

type Turn = Parameters<typeof pretendClaude>[0][number];

// Its prototypes write where the world answers.
export async function worldFactory(turns: Turn[] = []) {
  const pretend = pretendClaude(turns);
  // With Kobble's own extensions, Explorations among them.
  const staged = await kobbleStage(pretend.claude);
  const root = staged.session.createCompany({ name: "Acme", about: "" });
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  cpSync(join(ACME, "orders"), join(staged.project, "orders"), {
    recursive: true,
  });
  const company = JSON.parse(
    readFileSync(join(root, "factory.json"), "utf8"),
  ) as Record<string, unknown>;
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({
      ...company,
      products: ["orders"],
      // It says it runs at the factory's own address, which answers: an
      // address nothing answers at kept the check before "ready" waiting a
      // minute, and the test ran out of time under coverage.
      prototype: {
        start: `sh -c 'echo "$FACTORY_WORLD_URL" > world.tmp; mv world.tmp world.txt; echo FACTORY_URL=${staged.base}'`,
      },
    }),
  );
  const world = (id: string, init?: RequestInit) =>
    fetch(`${staged.base}/api/kobble/world/${id}`, init);
  const close = () => {
    staged.session.close();
    staged.server.close();
  };
  return {
    ...staged,
    ...pretend,
    root,
    store: new KobbleStore(root),
    world,
    close,
  };
}
