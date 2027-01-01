// What a card's trial copy gets of what the owner set up only for trying
// (trial-values.ts), and what the step there is told about it.

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  type Part,
  type Product,
} from "@software-factory/core";

import { TRIAL_KEYS } from "../../../outside/closed-copy.ts";
import { trialSettings } from "../../../trial-values.ts";
import type { Started } from "./copy-servers.ts";

// What the owner set up for trying, given to the products of a trial copy
// that ask for it, with the way out to that service only (trial-values.ts).
export function withTrialValues(
  parts: Part[],
  products: Pick<Product, "id" | "name" | "setup">[],
  copy: string,
  home?: string,
): Part[] {
  return parts.map((part) => {
    const product = products.find((one) => one.id === part.id);
    if (!product || !part.run) return part;
    const { env, reach } = trialSettings(product, copy, home);
    const names = Object.keys(env);
    if (names.length === 0) return part;
    return {
      ...part,
      env: {
        ...part.env,
        ...env,
        FACTORY_REACH: reach.join(","),
        [TRIAL_KEYS]: names.join(","),
      },
    };
  });
}

// What the step is told: which entries for trying are set up (the products
// have their values; the agent never does) and that it may add one.
export function trialSection(
  copy: string,
  available: Available,
  started: Started[],
  // The step tries the product (not Build).
  trying = false,
  home?: string,
): string {
  if (started.length === 0) return "";
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const notSetUp = trying ? NOT_SET_UP + WAITS : NOT_SET_UP;
  const lines = loaded.products
    .filter((product) => started.some((one) => one.id === product.id))
    .flatMap((product) => {
      const given = trialSettings(product, copy, home);
      return product.setup
        .filter((need) => need.for === "trying")
        .map(
          (need) =>
            `- **${product.name}**: ${need.name} (\`${need.key}\`), ${need.why} ${
              need.key in given.env ? SET_UP : notSetUp
            }`,
        );
    });
  return `
What is needed from outside only to try a product:

${[...lines, ADD_ONE].join("\n")}
`;
}

const SET_UP =
  "Set up: the product has it and may reach that service only. Try it for real, then clear away what your trial made there, and only that. Never read or print the value.";
const NOT_SET_UP =
  "Not set up: the made-up twin stands in. What that can't show stays an open line, and the card goes on.";
const WAITS =
  " Say on the card's page that it is not set up, and that it is set up under Needs setup (or Settings, Connections). When the card changes what only that service can show (such as how pull requests are merged), end with `needs you`, so it waits in Review.";
const ADD_ONE =
  '- Lacking a test account or the like? Name it under `setup` in the product\'s `product.json` with `"for": "trying"` (the fields: build/docs/keys.md), and go on: the owner is asked under Needs setup.';
