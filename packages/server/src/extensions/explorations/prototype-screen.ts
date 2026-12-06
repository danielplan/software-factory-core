// The screen a prototype is seen on (decision 0038): a phone's when the
// product it changes is built on a phone kit (an Expo app), a computer's
// otherwise. The prototype runs for the whole company, so the product is
// the one its version changes; the screen is kept on the prototype, which
// the board and the pictures follow.

import { relative, sep } from "node:path";

import {
  findProducts,
  type Kit,
  type KobbleStore,
  type Product,
  type Screen,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { baseBranchOf } from "../../base-branch.ts";
import { git } from "../../prototypes/copies.ts";
import { withThing } from "./board-things.ts";
import { prototypeOf } from "./versions.ts";

type Shown = Pick<Product, "folder" | "kind" | "screen">;

// The screen of a product: its own, else its kit's.
function screenOfProduct(product: Shown, kits: Kit[]): Screen | undefined {
  return (
    product.screen ?? kits.find((kit) => kit.kind === product.kind)?.screen
  );
}

// The screen for the files a version changed (from the project's folder):
// the first changed product with a screen decides; with none changed, a
// phone only when every product with a screen is a phone app.
export function screenOfChanges(
  changed: string[],
  products: Shown[],
  on: { project: string; kits: Kit[] },
): Screen {
  const shown = products.flatMap((product) => {
    const screen = screenOfProduct(product, on.kits);
    if (!screen) return [];
    const folder = relative(on.project, product.folder).split(sep).join("/");
    return [{ folder, screen }];
  });
  const inside = (file: string, folder: string) =>
    folder === "" || file === folder || file.startsWith(`${folder}/`);
  for (const file of changed) {
    const owner = shown.find((one) => inside(file, one.folder));
    if (owner) return owner.screen;
  }
  const all = shown.length > 0 && shown.every((one) => one.screen === "phone");
  return all ? "phone" : "desktop";
}

// The screen of a prototype, from what its branch changed against the
// base branch (its copies are worktrees of the project, so the project has
// the branch); none when it cannot be told.
export async function screenOfBranch(
  on: { project: string; root: string },
  branch: string,
): Promise<Screen | null> {
  try {
    const base = await baseBranchOf(on.project);
    const said = git(on.project, [
      "diff",
      "--name-only",
      `${base}...${branch}`,
    ]);
    const changed = said.split("\n").filter(Boolean);
    const { products } = findProducts(on.root);
    return screenOfChanges(changed, products, {
      project: on.project,
      kits: allKits,
    });
  } catch {
    return null;
  }
}

type KeptOn = {
  project: string;
  root: string;
  store: () => KobbleStore;
  onChange: () => void;
};

// The screen of a new prototype from the product Tinker makes it in, kept
// before anything changed, so the board shows it on a phone's screen while
// it is made; what the branch changes decides again once a version is made.
export function keepScreenOfProduct(
  on: Pick<KeptOn, "store" | "onChange">,
  exploration: string,
  key: string,
  product: Shown,
): void {
  const board = on.store().board(exploration);
  const made = prototypeOf(board, key);
  const screen = screenOfProduct(product, allKits);
  if (!made || made.screen || !screen) return;
  on.store().saveBoard(exploration, withThing(board, { ...made, screen }));
  on.onChange();
}

// The screen kept on the prototype: worked out once a version is made, and
// on opening one that does not say yet (made before phones had theirs).
export async function keepScreen(
  on: KeptOn,
  exploration: string,
  key: string,
  only: "unknown" | "always" = "always",
): Promise<void> {
  const before = prototypeOf(on.store().board(exploration), key);
  if (!before || (only === "unknown" && before.screen)) return;
  const screen = await screenOfBranch(on, before.branch);
  const board = on.store().board(exploration);
  const now = prototypeOf(board, key);
  if (!screen || !now || now.screen === screen) return;
  on.store().saveBoard(exploration, withThing(board, { ...now, screen }));
  on.onChange();
}
