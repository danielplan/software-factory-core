// A copy of the product on the newest main to try a bug out in (Sieve, card
// #674): the same copy, start and stand-ins the feature check uses, so there
// is no second way to start the product. The copy is a folder of its own
// beside the builder's (`tryout`), made clean from main; its packages follow
// main's lock file; its products with a page start on the copy's own ports
// with made-up data (copy-servers.ts) and are stopped when the try-out ends;
// what the try-out left in the copy is cleaned away. Never the owner's app,
// and never the owner's settings or data.

import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  run,
  type Workspace,
} from "@software-factory/core";

import { CopyProblem, type TryCopy } from "../../../plugs/work.ts";
import { stopLeftovers } from "./leftovers.ts";
import { productsSection } from "./copy-products.ts";
import { withCopyProducts } from "./copy-servers.ts";
import { ScreensDidNotStart } from "./screens-failed.ts";
import { readyCopy } from "./shared-builds.ts";

// What the copy is made, readied and started with: the real ones, unless a
// test gives others.
export type TryCopyTools = {
  workspace: Pick<Workspace, "path" | "prepareReadOnly">;
  available: Available;
  ready?: (
    path: string,
    onActivity: (line: string) => void,
  ) => Promise<{ ok: boolean; output: string }>;
  products?: typeof withCopyProducts;
  tidy?: (path: string) => Promise<void>;
};

const LAST_LINES = 8;

export async function inCopyOfMain<T>(
  tools: TryCopyTools,
  use: (copy: TryCopy) => Promise<T>,
  onActivity: (line: string) => void = () => undefined,
): Promise<T> {
  const { workspace, available } = tools;
  try {
    onActivity("Making a copy of the product to try it in");
    // What a try-out before left running would hold this one's ports.
    await stopLeftovers(workspace.path);
    await workspace.prepareReadOnly();
  } catch (error) {
    throw new CopyProblem(
      `The factory could not make a copy of the product: ${messageOf(error)}`,
    );
  }
  const path = workspace.path;
  const shots = join(path, FACTORY_FOLDER, "scratch");
  try {
    const ready = await (tools.ready ?? defaultReady(available))(
      path,
      onActivity,
    );
    if (!ready.ok)
      throw new CopyProblem(
        `The product's packages could not be installed in a copy:\n${lastLines(ready.output)}`,
      );
    return await (tools.products ?? withCopyProducts)(
      path,
      available,
      onActivity,
      async (started) => {
        if (started.length === 0)
          throw new CopyProblem(
            "The factory starts no product with a page, so there is nothing to open.",
          );
        mkdirSync(shots, { recursive: true });
        return await use({
          path,
          shots,
          about: productsSection(path, available, started),
        });
      },
    );
  } catch (error) {
    if (error instanceof ScreensDidNotStart)
      throw new CopyProblem(didNotStart(error.message));
    throw error;
  } finally {
    rmSync(shots, { recursive: true, force: true });
    await stopLeftovers(path);
    await (tools.tidy ?? tidy)(path).catch(() => undefined);
  }
}

const defaultReady =
  (available: Available) =>
  (path: string, onActivity: (line: string) => void) =>
    readyCopy(path, { available, onActivity });

// What the try-out left in the copy goes: changes to files git keeps, and
// files it does not know.
async function tidy(path: string): Promise<void> {
  await run("git", ["-C", path, "checkout", "--quiet", "--force", "--", "."]);
  await run("git", ["-C", path, "clean", "--quiet", "-fd"]);
}

// The launcher's words for the products that did not start, without the
// feature check's own first sentence, and in plain words: the page shows them
// as they are, so no markdown, no program output and no hint at technical
// details the page does not show.
export function didNotStart(message: string): string {
  const [, ...why] = message.split("\n\n");
  const plain = why
    .filter((part) => !part.startsWith("```"))
    .map((part) =>
      part
        .replaceAll("**", "")
        .replaceAll(/ \(`[^`]*`\)/g, "")
        .replace(" Look at the technical details, then press Try again.", ""),
    );
  return ["The product did not start in a copy of its own.", ...plain].join(
    "\n\n",
  );
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const lastLines = (output: string): string =>
  output.trim().split("\n").slice(-LAST_LINES).join("\n");
