// What setting up a new factory sends (api.ts).

import type { Product } from "@software-factory/core";

// A product to describe in the new factory: found in existing code, or new
// (made with its kit's starter in `folder`).
export type SetupProduct = {
  id: string;
  name: string;
  kind: string;
  folder: string;
  about: string;
  port?: number;
  commands?: Product["commands"];
  isNew: boolean;
  users?: { who: string; does: string }[];
  dependsOn?: string[];
  // Its first blueprint, drafted from its code.
  blueprint?: string;
  // Its made-up world's folder and its settings in a working copy, from
  // its kit's starter (create-products.ts).
  world?: string;
  copyEnv?: Record<string, string>;
  tryIt?: { about: string; situation: string };
};
