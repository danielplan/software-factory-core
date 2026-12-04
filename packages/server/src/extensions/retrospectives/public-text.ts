// What of a factory finding may go to Kobble's feedback board, which is
// public: only what went wrong in Kobble, in general words. The kobold is
// asked to write it so (look-back.ts); this is the check before sending.
// The team's own words (the company, its products, their folders, the
// project's path) and emails, web addresses, paths on this computer and
// quoted code never leave. The lines from the trace stay on this computer
// in any case: they are never part of a post.

import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

import {
  COMPANY_FILE,
  findProducts,
  readCompany,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import type { Seen } from "./look-back.ts";

export type TeamWords = {
  // Names: the company's, its factory's and kobold's, its products' names
  // and ids, the project's folder name.
  names: string[];
  // Paths: the project's, the products' folders (as listed and in full),
  // the home folder.
  paths: string[];
};

// Words too common in Kobble's own talk to count as the team's, even when
// a product is called so.
const COMMON = new Set([
  "app",
  "apps",
  "web",
  "api",
  "site",
  "server",
  "client",
  "mobile",
  "backend",
  "frontend",
  "core",
  "docs",
  "kobble",
  "factory",
]);
const SHORTEST = 3;

const EMAIL = /(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const WEB_ADDRESS = /\bhttps?:\/\/\S+/gi;
const LOCAL_PATH =
  /(?:~\/|\/(?:Users|home|root|var|opt|srv|private|tmp|mnt|Volumes)\/|\b[A-Za-z]:\\)\S*/g;
const CODE_BLOCK = /```[\s\S]*?(?:```|$)/g;
const TAKEN_OUT = "[taken out]";

// The team's words, from its factory: what never goes on the public board.
export function teamWordsOf(project: string, factory: string): TeamWords {
  const read = readCompany(join(factory, COMPANY_FILE));
  const company = "company" in read ? read.company : null;
  const products = findProducts(factory).products;
  const names = [
    company?.name,
    company?.brand?.factory,
    company?.brand?.kobold,
    basename(project),
    ...products.flatMap((product) => [product.name, product.id]),
  ];
  const paths = [
    project,
    homedir(),
    ...(company?.products ?? []),
    ...(company?.products ?? []).map((folder) => resolve(project, folder)),
    ...products.map((product) => product.folder),
  ];
  return {
    names: [...new Set(names.filter((name) => name !== undefined))],
    paths: [...new Set(paths.filter((path) => path !== "." && path !== "/"))],
  };
}

function namePattern(name: string): RegExp {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu");
}

function namesThatCount(words: TeamWords): string[] {
  return words.names
    .map((name) => name.trim())
    .filter(
      (name) => name.length >= SHORTEST && !COMMON.has(name.toLowerCase()),
    );
}

// What in the text is the team's, said in a few words; none when the text
// may go on the public board as it is.
export function teamsIn(text: string, words: TeamWords): string[] {
  const found: string[] = [];
  if (words.paths.some((path) => path.length > 1 && text.includes(path)))
    found.push("a path of the project");
  if (namesThatCount(words).some((name) => namePattern(name).test(text)))
    found.push("a name of the company or its products");
  if (new RegExp(EMAIL.source).test(text)) found.push("an email");
  if (new RegExp(WEB_ADDRESS.source, "i").test(text))
    found.push("a web address");
  if (new RegExp(LOCAL_PATH.source).test(text))
    found.push("a path on this computer");
  if (text.includes("```")) found.push("quoted code");
  return found;
}

// The text with what is the team's taken out.
export function scrubbed(text: string, words: TeamWords): string {
  let out = text
    .replace(CODE_BLOCK, TAKEN_OUT)
    .replace(EMAIL, TAKEN_OUT)
    .replace(WEB_ADDRESS, TAKEN_OUT);
  const paths = words.paths
    .filter((path) => path.length > 1)
    .sort((a, b) => b.length - a.length);
  for (const path of paths) out = out.split(path).join(TAKEN_OUT);
  out = out.replace(LOCAL_PATH, TAKEN_OUT);
  for (const name of namesThatCount(words))
    out = out.replace(namePattern(name), TAKEN_OUT);
  return out;
}

// The post for Kobble's board: what went wrong in Kobble and why it is
// Kobble's, never the lines from the trace. By itself, a finding that
// names something of the team's is refused; sent by the team, that is
// taken out.
export function publicPost(
  finding: Pick<Seen, "title" | "what" | "why"> & { times: number },
  words: TeamWords,
  by: "team" | "itself",
  version: string,
): { title: string; body: string } {
  const said = [finding.title, finding.what, finding.why];
  const teams = [...new Set(said.flatMap((text) => teamsIn(text, words)))];
  if (by === "itself" && teams.length > 0)
    throw new Refused(
      `This finding names ${teams.join(", ")}, so it waits for the team.`,
    );
  const [title = "", what = "", why = ""] = said.map((text) =>
    scrubbed(text, words),
  );
  const body = [
    what,
    why && `**Why it is Kobble's:** ${why}`,
    `Seen ${String(finding.times)} ${finding.times === 1 ? "time" : "times"}, on Kobble ${version}. Found by a retrospective.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { title, body };
}
