// Two made-up computers that share a project through a made-up origin, for
// the memory's tests.

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  FACTORY_FOLDER,
  KobbleStore,
  run,
  startMemory,
} from "@software-factory/core";

import { personasOffer } from "../src/extensions/personas/index.ts";
import { signalsOffer } from "../src/extensions/signals/offer.ts";
import { namesIn } from "../src/memory/screen.ts";
import { MemorySync, QUIET_MS } from "../src/memory/sync.ts";

export const PAGE = "docs/ui/buttons.md";

export type Computer = {
  folder: string;
  sync: MemorySync;
  git: (...args: string[]) => Promise<string>;
  write: (path: string, text: string) => void;
  read: (path: string) => string | null;
};

export async function computers(isPublic = false) {
  const temp = mkdtempSync(join(tmpdir(), "memory-"));
  const origin = join(temp, "origin.git");
  await run("git", ["init", "--quiet", "--bare", "-b", "main", origin]);
  let clock = 1_000_000;
  const open = (name: string): Computer => {
    const folder = join(temp, name);
    const store = () => new KobbleStore(join(folder, FACTORY_FOLDER));
    return {
      folder,
      sync: new MemorySync({
        project: folder,
        isPublic: () => Promise.resolve(isPublic),
        names: () =>
          namesIn(
            signalsOffer(store, () => null),
            personasOffer(store),
          ),
        now: () => clock,
      }),
      git: (...args) => run("git", ["-C", folder, ...args]),
      write: (path, text) => {
        mkdirSync(dirname(join(folder, path)), { recursive: true });
        writeFileSync(join(folder, path), text);
      },
      read: (path) => {
        try {
          return readFileSync(join(folder, path), "utf8");
        } catch {
          return null;
        }
      },
    };
  };
  const clone = async (name: string) => {
    await run("git", ["clone", "--quiet", origin, join(temp, name)]);
    const one = open(name);
    await one.git("config", "user.email", "test@example.com");
    await one.git("config", "user.name", "Test");
    return one;
  };
  const first = await clone("first");
  startMemory(join(first.folder, "factory"));
  first.write(PAGE, "# Buttons\n\nRounded.\n");
  first.write(
    "factory/factory.json",
    JSON.stringify({ name: "Acme", products: [], design: [PAGE] }),
  );
  first.write("factory/.gitignore", "settings/\n");
  await first.git("checkout", "--quiet", "-B", "main");
  await first.git("add", "-A");
  await first.git("commit", "--quiet", "-m", "start");
  await first.git("push", "--quiet", "origin", "main");
  await first.git("remote", "set-head", "origin", "main");
  const second = await clone("second");

  // A look, then a minute of quiet, then the look that pushes.
  const share = async (one: Computer) => {
    clock += 200_000;
    await one.sync.tick();
    clock += QUIET_MS;
    await one.sync.tick();
  };
  // A look that asks for the others' changes.
  const look = async (one: Computer) => {
    clock += 200_000;
    await one.sync.tick();
  };
  // A file on the shared branch; null when it is not there.
  const shared = (path: string) =>
    run("git", ["-C", origin, "show", `factory/memory:${path}`]).catch(
      () => null,
    );
  return {
    origin,
    first,
    second,
    share,
    look,
    shared,
    wait: (ms: number) => {
      clock += ms;
    },
    remove: () => {
      rmSync(temp, { recursive: true, force: true });
    },
  };
}
