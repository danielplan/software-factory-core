// The pictures of a prototype's versions: each variant photographed once a
// version runs (Playwright, as the usage log's pictures), kept on this
// computer beside the exploration (kobble/explorations/<id>/looks/, not in
// git); the history says which variants were. A version gone back to has
// the pictures of the one it brings back: the same code.

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import {
  addToGitignore,
  IGNORED_LOOKS,
  type KobbleStore,
} from "@software-factory/core";

import { inTheWay } from "../../prototypes/in-the-way.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import {
  type Photograph,
  playwrightPhotograph,
} from "../../kobble/usage-pictures.ts";
import { withThing } from "./board-things.ts";
import { keepScreen } from "./prototype-screen.ts";
import { type Made, prototypeOf, shownAddress } from "./versions.ts";

// The pictures of a version, on this computer.
export function picturesFolder(root: string, exploration: string): string {
  return join(root, "kobble", "explorations", exploration, "looks", "versions");
}

// A version's picture of one variant ("" when it has none to switch
// between): `<key>-<commit>-<variant>.png`.
export function pictureName(key: string, commit: string, variant: string) {
  return `${key}-${commit.slice(0, 12)}-${variant || "base"}.png`;
}

export const PICTURE_NAME = /^[A-Z]\d*-[0-9a-f]{7,12}-(?:[A-Z]|base)\.png$/;

// The pictures of the version gone back to are the new version's too: the
// same code.
export function samePictures(
  root: string,
  on: { exploration: string; key: string },
  from: { commit: string; pictures: string[] },
  to: string,
): string[] {
  const folder = picturesFolder(root, on.exploration);
  return from.pictures.filter((variant) => {
    const old = join(folder, pictureName(on.key, from.commit, variant));
    if (!existsSync(old)) return false;
    try {
      copyFileSync(old, join(folder, pictureName(on.key, to, variant)));
      return true;
    } catch {
      return false;
    }
  });
}

type PicturesOn = {
  root: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  onChange: () => void;
  photograph?: Photograph;
  inTheWay?: (address: string) => Promise<string | null>;
};

// A version made: the screen it is seen on kept on the prototype, then,
// once it runs, each variant photographed on that screen.
export async function seeVersion(
  on: PicturesOn & { project: string },
  exploration: string,
  key: string,
  made: { commit: string; runs: boolean },
): Promise<void> {
  await keepScreen(on, exploration, key);
  if (made.runs) await photographVersion(on, exploration, key, made.commit);
}

// The size a version is photographed at: a computer's screen, or a phone's.
export const SIZES = { desktop: "1440,900", phone: "390,844" } as const;

// As the card opens it: on its first address, when it lists any.
function asOpened(made: Made): Made {
  const opens = made.moments?.[0]?.opens;
  return opens ? { ...made, opens } : made;
}

// Each variant of a version, photographed as it runs; nothing when it
// cannot be (no browser, it stopped).
async function photographVersion(
  on: PicturesOn,
  exploration: string,
  key: string,
  commit: string,
): Promise<void> {
  const url = on.mode.runOf(exploration, key).url;
  const made = prototypeOf(on.store().board(exploration), key);
  if (!url || !made) return;
  await sayWhatIsInTheWay(on, exploration, key, shownAddress(url, made));
  const folder = picturesFolder(on.root, exploration);
  mkdirSync(folder, { recursive: true });
  addToGitignore(on.root, IGNORED_LOOKS);
  const take = on.photograph ?? playwrightPhotograph;
  const shown =
    (made.variants?.length ?? 0) > 1
      ? (made.variants ?? []).map((one) => one.key)
      : [""];
  const pictures: string[] = [];
  for (const variant of shown)
    try {
      const file = join(folder, pictureName(key, commit, variant));
      await take(
        shownAddress(url, { ...asOpened(made), variant }),
        file,
        SIZES[made.screen ?? "desktop"],
      );
      pictures.push(variant);
    } catch {
      break;
    }
  if (pictures.length > 0) pictured(on, exploration, key, { commit, pictures });
}

// The board opens a version on the page the change is on, signed out and
// in a frame: said on the prototype when that cannot show it.
async function sayWhatIsInTheWay(
  on: PicturesOn,
  exploration: string,
  key: string,
  address: string,
): Promise<void> {
  const url = on.mode.runOf(exploration, key).url;
  const why = await (on.inTheWay ?? inTheWay)(address);
  if (why && on.mode.runOf(exploration, key).url === url)
    on.mode.set(exploration, key, { problem: why });
}

// The history says which variants of a version were photographed.
function pictured(
  on: PicturesOn,
  exploration: string,
  key: string,
  taken: { commit: string; pictures: string[] },
): void {
  const store = on.store();
  const board = store.board(exploration);
  const made = prototypeOf(board, key);
  if (!made) return;
  const history = (made.history ?? []).map((one) =>
    one.commit === taken.commit ? { ...one, pictures: taken.pictures } : one,
  );
  store.saveBoard(exploration, withThing(board, { ...made, history }));
  on.onChange();
}
