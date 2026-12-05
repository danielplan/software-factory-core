// Where a prototype's version is: its copy of the code on its branch, told
// where the exploration's made-up world answers when the project has one,
// and which product's folder it is in (FACTORY_PRODUCT) once that is known,
// so the start command starts that app before anything is changed.

import type { KobbleStore } from "@software-factory/core";

import { type PrototypeCopy, versionCopy } from "../../prototypes/copies.ts";
import { Refused } from "../../refused.ts";
import { keptProduct } from "./product-of-prototype.ts";
import { prototypeOf } from "./versions.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export function copyOfVersion(
  on: {
    project: string;
    store: () => KobbleStore;
    worlds: ExplorationWorlds;
  },
  worldUrl: string,
  exploration: string,
  key: string,
): PrototypeCopy {
  const made = prototypeOf(on.store().board(exploration), key);
  if (!made) throw new Refused(`${exploration} has no prototype ${key} yet.`);
  const copy = versionCopy(on.project, exploration, key, made.branch);
  const product = keptProduct(copy.folder);
  return {
    ...copy,
    env: {
      ...copy.env,
      ...(product === null ? {} : { FACTORY_PRODUCT: product || "." }),
      ...(worldUrl && on.worlds.offered()
        ? { FACTORY_WORLD_URL: `${worldUrl}/${exploration}` }
        : {}),
    },
  };
}
