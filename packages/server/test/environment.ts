// The real environment for a test that crosses parts (decision 0083): a
// fresh copy of Kobble's demo (examples/acme) made a project, with its
// products made whole from their kits' starters and its board on this
// computer, and the real server on it, its routes and its saves. Only the
// outside world is faked: the AI's replies (`claude`, a recording's replay or
// a pretend) and GitHub (the stand-in the stage gives, which refuses).

import { join } from "node:path";

import { type Claude, KobbleStore } from "@software-factory/core";

import { allKits } from "@software-factory/kits";

import { copiesFolder } from "../src/extensions/factory/builder/connect-work.ts";
import { rememberBuilder } from "../src/extensions/factory/builder/builder-switch.ts";
import { makeEnvironment } from "../src/app/environment/make.ts";
import { openEnvironment } from "../src/app/environment/open.ts";
import { ACME } from "./kobble-factory.ts";
import { stage } from "./stage.ts";

export async function inEnvironment(claude?: Claude) {
  const staged = await stage(
    claude,
    async (project) => {
      makeEnvironment(ACME, project);
      await openEnvironment(project);
      // The builder is a part of its own: it takes no card (and no AI
      // reply) unless a test starts it.
      rememberBuilder(copiesFolder(project), false);
    },
    undefined,
    [],
    undefined,
    true,
    allKits,
  );
  const root = join(staged.project, "factory");
  const read = async <T>(path: string) =>
    (await (await fetch(`${staged.base}${path}`)).json()) as T;
  const press = async (path: string, body: unknown = {}) => {
    const response = await staged.post(path, body);
    return {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
    };
  };
  const close = async () => {
    staged.session.close();
    staged.server.closeAllConnections();
    await new Promise((done) => staged.server.close(done));
  };
  return { ...staged, root, store: new KobbleStore(root), read, press, close };
}
