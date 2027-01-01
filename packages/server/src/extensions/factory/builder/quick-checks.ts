// The build line's Quick check: what can be known of a change in a minute or
// so, before Mimic tries it (near-runs.ts): the tests near it, the types,
// lint and format of its files, and the project's small checks. All tests run
// once, in the merge line.

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  isTestCode,
  loadFactory,
} from "@software-factory/core";

import { type Near, nearRuns } from "../../../near-runs.ts";
import type { Check, CheckResult } from "./checks.ts";
import { checkEnvIn } from "./copy-addresses.ts";

// Text and pictures: no test is missed for these.
const NO_CODE = /\.(?:mdx?|txt|png|jpe?g|gif|svg|webp|ico)$/i;

// The checks near the change; null when they cannot say enough about it: code
// of the product changed that no test imports, or a test nothing here can run
// alone. Test code alone (a click-through, its helpers) changes no product, and
// all tests would take as long as the merge line's run. `partly`
// takes what there is even then: a mended card, which all tests check again in
// the merge line.
export function quickChecks(
  copy: string,
  available: Available,
  changed: string[],
  onActivity: (line: string) => void,
  partly = false,
): Check[] | null {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return null;
  let near: Near;
  try {
    near = nearRuns(copy, loaded.products, changed);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    onActivity(`The tests near the change could not be found: ${why}`);
    return null;
  }
  const code = changed.some((file) => !NO_CODE.test(file) && !isTestCode(file));
  const unsure = near.unrun.length > 0 || (code && near.tests.length === 0);
  if (unsure && !partly) return null;
  return near.runs.map(({ product, what, command, cwd, name }) => {
    const { testFile } = product.commands;
    return {
      name: name
        ? `${product.name}: ${name}`
        : `${product.name}: ${what} near the change`,
      folder: cwd,
      command,
      product: product.name,
      env: checkEnvIn(copy, available, [product]),
      ...(testFile && what === "tests" ? { testFile } : {}),
    };
  });
}

// ESLint's words when it broke down itself, on a file the project's own lint
// never looks at, say: that is no fault in the change.
const LINT_BROKE = /Oops! Something went wrong/;

export const lintBroke = (results: CheckResult[]): boolean =>
  results.some((one) => !one.ok && LINT_BROKE.test(one.output));
