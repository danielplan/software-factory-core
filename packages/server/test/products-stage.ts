// A project with three products and a pretend shell that says what ran, for
// the tests of the factory's checks (verify, check-format).

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  addProduct,
  createFactoryFolder,
  defineKit,
} from "@software-factory/core";
import { templateFolder } from "@software-factory/knowledge-base";
import { templatesFolder } from "@software-factory/skills";

import type { Shell } from "../src/verify-command.ts";

const templates = {
  knowledgeBase: templateFolder,
  agents: join(templatesFolder, "AGENTS.md"),
};

export const kit = defineKit({
  id: "web",
  name: "Web",
  about: "A stand-in.",
  kind: "web",
  commands: { verify: "npm run kit-verify" },
});

export function factoryWithProducts() {
  const project = mkdtempSync(join(tmpdir(), "checked-"));
  const root = join(project, "factory");
  createFactoryFolder(root, { name: "Shop" }, templates);
  const product = (id: string, commands: Record<string, string>) => {
    const folder = join(project, id);
    mkdirSync(folder);
    addProduct(root, { id, name: id, kind: "web", folder, commands });
    return folder;
  };
  const app = product("app", { verify: "npm run verify" });
  const server = product("server", {});
  const plain = product("plain", {});
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ scripts: { "format:check": "prettier --check ." } }),
  );
  writeFileSync(join(server, "package.json"), "not json");
  return { project, app, server, plain };
}

export async function said(
  check: (out: (line: string) => void, shell: Shell) => Promise<number>,
  fails: string[] = [],
) {
  const ran: string[] = [];
  const lines: string[] = [];
  const shell = (command: string, cwd: string) => {
    ran.push(`${cwd.split(/[\\/]/).pop() ?? ""}: ${command}`);
    return !fails.includes(command);
  };
  const code = await check((line) => lines.push(line), shell);
  return { code, ran, said: lines.join("\n") };
}
