// A made-up factory with a usage log, and reading what was written.

import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

import { LoggedStore } from "../src/kobble/logged-store.ts";
import { UsageLog } from "../src/kobble/usage-log.ts";

export const ACME = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "examples",
  "acme",
);
export function factory() {
  const project = mkdtempSync(join(tmpdir(), "follow-"));
  const root = join(project, "factory");
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  return { project, root };
}

export type Line = Record<string, unknown> & { event: string };

export const linesOf = (folder: string) =>
  readFileSync(join(folder, "usage.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Line);

export function oneOf(lines: Line[], event: string): Line {
  const found = lines.filter((one) => one.event === event);
  assert.ok(found[0], `no ${event}`);
  return found.at(-1) as Line;
}

export function started(version?: string) {
  const { project, root } = factory();
  const folder = join(project, "log");
  let tick = 0;
  const usage = new UsageLog(
    folder,
    () => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)),
    version,
  );
  const store = new LoggedStore(root, project, usage);
  const [first] = new KobbleStore(root).all("explorations");
  assert.ok(first);
  const id = "X-90";
  store.put("explorations", {
    ...first,
    id,
    title: "Reminders",
    status: "exploring",
    work: null,
  });
  return { project, root, folder, usage, store, id };
}

export const card = (store: KobbleStore, id: string, title: string) =>
  store
    .board(id)
    .things.find((one) => one.kind === "card" && one.title === title)?.id ?? "";
