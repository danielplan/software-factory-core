// What may not go on Kobble's feedback board, which is public: the team's own
// words (the company, its products, their folders, the project's path),
// emails, web addresses, paths on this computer, secrets and quoted code.
// Whoever writes a post for the board (a retrospective's finding, what
// Sprocket sends) checks it here first: `teamsIn` says what is in a text,
// `scrubbed` takes it out.

import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

import {
  COMPANY_FILE,
  findProducts,
  readCompany,
} from "@software-factory/core";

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
// A key or token: a well-known prefix (an AI service's, GitHub's, Slack's,
// AWS's), "password: …" or "api_key=…", or one long unbroken run of letters
// and digits (a hash or a token), which no word of Kobble's talk is.
const SECRETS = [
  /\b(?:sk|pk|rk)-[\w-]{10,}/g,
  /\b(?:ghp|gho|ghs|ghu|ghr|github_pat)_\w{10,}/g,
  /\bxox[abprs]-[\w-]{10,}/g,
  /\bAKIA[0-9A-Z]{12,}/g,
  /\b(?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*\S+/gi,
  /\b(?=\w*\d)(?=\w*[A-Za-z])[\w-]{32,}\b/g,
];
// A private key pasted whole.
const PRIVATE_KEY = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const TAKEN_OUT = "[taken out]";

const isIn = (pattern: RegExp, text: string): boolean =>
  new RegExp(pattern.source, pattern.flags).test(text);

export const holdsEmail = (text: string): boolean => isIn(EMAIL, text);

export const holdsSecret = (text: string): boolean =>
  SECRETS.some((secret) => isIn(secret, text)) || isIn(PRIVATE_KEY, text);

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
  if (holdsEmail(text)) found.push("an email");
  if (new RegExp(WEB_ADDRESS.source, "i").test(text))
    found.push("a web address");
  if (new RegExp(LOCAL_PATH.source).test(text))
    found.push("a path on this computer");
  if (holdsSecret(text)) found.push("a secret");
  if (text.includes("```")) found.push("quoted code");
  return found;
}

// The text with what is the team's taken out.
export function scrubbed(text: string, words: TeamWords): string {
  let out = text.replace(CODE_BLOCK, TAKEN_OUT);
  for (const secret of SECRETS) out = out.replace(secret, TAKEN_OUT);
  out = out.replace(EMAIL, TAKEN_OUT).replace(WEB_ADDRESS, TAKEN_OUT);
  const paths = words.paths
    .filter((path) => path.length > 1)
    .sort((a, b) => b.length - a.length);
  for (const path of paths) out = out.split(path).join(TAKEN_OUT);
  out = out.replace(LOCAL_PATH, TAKEN_OUT);
  for (const name of namesThatCount(words))
    out = out.replace(namePattern(name), TAKEN_OUT);
  return out;
}
