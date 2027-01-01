// An error of Kobble itself comes into Signals when the project is Kobble's
// own repository: what its page reports (uncaught errors, a card or sketch
// that stopped) and what its server catches that nobody did. In every other
// project nothing is kept: Kobble's errors are not that product's. A ticket
// can end up on a public board, so only the error, the version and the kind
// of page are kept, cleaned of folders, names and quoted words.

import { createHash } from "node:crypto";
import { basename } from "node:path";

import { CORE_VERSION, kobbleHome, listProjects } from "@software-factory/core";
import { z } from "zod";

import { isTrial } from "./feedback/trial-board.ts";
import type { Route } from "./http.ts";
import { endedUnknown } from "./log/life.ts";
import type { SignalsPlug } from "./plugs/signals.ts";
import { isKobbleSource } from "./updates/running-kobble.ts";

// The pages of Kobble, by the first part of their address, as the sidebar
// names them. Anything else is not said: an address may hold a name.
const PAGES: Record<string, string> = {
  "": "Home",
  home: "Home",
  system: "System",
  docs: "Docs",
  signals: "Signals",
  planning: "Planning",
  factory: "Factory",
  testing: "Testing",
  shipping: "Shipping",
  marketplace: "Marketplace",
  settings: "Settings",
};

const WHAT = {
  page: "A page of Kobble hit an error",
  card: "A card on the board stopped working",
  sketch: "A sketch on the board stopped working",
  server: "Kobble's server hit an error",
};

const reportSchema = z.object({
  where: z.enum(["page", "card", "sketch"]),
  error: z.string().min(1).max(2000),
  page: z.string().max(40),
  version: z.string().regex(/^[\w.-]{1,40}$/),
  times: z.number().int().min(1).max(1000),
});

// A connection that was lost or given up is not a mistake of Kobble's, and
// neither is the browser's notice that a layout took one more frame.
const NOT_COUNTED = [
  "failed to fetch",
  "fetch failed",
  "networkerror",
  "load failed",
  "econnreset",
  "econnrefused",
  "econnaborted",
  "epipe",
  "etimedout",
  "enotfound",
  "eai_again",
  "socket hang up",
  "premature close",
  "aborterror",
  "was aborted",
  "resizeobserver loop",
  "script error",
];

export const counted = (error: string): boolean => {
  const said = error.toLowerCase();
  return (
    !NOT_COUNTED.some((one) => said.includes(one)) &&
    !said.endsWith(": terminated")
  );
};

const GONE = "…";

const OPENING = `"'\`“‘«`;
const CLOSING = `"'\`”’»`;
const LETTER = /[\p{L}\p{N}]/u;

// Where the quote that opens at `at` closes: a quote mark no letter follows
// (an apostrophe inside a word is not one); -1 when it never does.
function closes(text: string, at: number): number {
  for (let i = at + 1; i < text.length; i++)
    if (CLOSING.includes(text[i] ?? "") && !LETTER.test(text[i + 1] ?? ""))
      return i;
  return -1;
}

// Without quoted words, but the name of what the code read or set.
function unquoted(text: string): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const char = text[i] ?? "";
    const opens = OPENING.includes(char) && !LETTER.test(text[i - 1] ?? "");
    const end = opens ? closes(text, i) : -1;
    if (end === -1) {
      out += char;
      i += 1;
      continue;
    }
    const inside = text.slice(i + 1, end);
    const property =
      /(reading|setting) $/.test(out) && /^[$\w]{1,30}$/.test(inside);
    out += property ? text.slice(i, end + 1) : GONE;
    i = end + 1;
  }
  return out;
}

const startsFolder = (word: string): boolean =>
  /^[(="':]?(~?\/|[A-Za-z]:\\|\\\\)/.test(word);

// A word that is an address, a folder or file, an email or a key.
const hidden = (word: string): boolean =>
  word.includes("/") ||
  word.includes("\\") ||
  (word.includes("@") && word.includes(".")) ||
  (word.length >= 24 && /\d/.test(word) && /^[\w-]+$/.test(word));

// Folders and the like gone. A folder that starts a word may hold spaces:
// all that follows goes with it.
function unfoldered(text: string): string {
  const words = text.split(" ");
  const from = words.findIndex(startsFolder);
  const kept = from === -1 ? words : [...words.slice(0, from), GONE];
  return kept.map((word) => (hidden(word) ? GONE : word)).join(" ");
}

function unnamed(text: string, names: string[]): string {
  return names
    .filter((name) => name.length > 2)
    .reduce((out, name) => {
      const plain = name.replace(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);
      const word = `(?<![\\p{L}\\p{N}])${plain}(?![\\p{L}\\p{N}])`;
      return out.replace(new RegExp(word, "giu"), GONE);
    }, text);
}

// Data written out (a schema's complaint, an answer) may say anything.
function undumped(text: string): string {
  const at = text.split(": ").findIndex((part) => /^[[{]/.test(part));
  return at === -1 ? text : [...text.split(": ").slice(0, at), GONE].join(": ");
}

// The error's first line, without anything that is not Kobble's: addresses,
// folders, emails, keys, quoted words and the names of the projects.
export function cleaned(error: string, names: string[] = []): string {
  const line = (error.split("\n")[0] ?? "").slice(0, 500);
  const out = undumped(unnamed(unfoldered(unquoted(line)), names));
  return out.trim().slice(0, 200) || "An error without a message";
}

// Every name of `most` letters or fewer taken out.
const shortened = (text: string, most: number): string =>
  text.replace(/[$\w]+/g, (name) => (name.length <= most ? "_" : name));

// The same error whatever the version: a release build shortens names
// differently each time, so short names and numbers do not tell them apart.
export function keyOf(place: string, error: string): string {
  const [subject = "", ...rest] = error.split(" is not ");
  // What "is not defined", "is not a function" and the like is said of.
  const words = subject.split(" ");
  const short =
    rest.length > 0
      ? [...words.slice(0, -1), shortened(words.at(-1) ?? "", 3)].join(" ")
      : subject;
  const same = shortened([short, ...rest].join(" is not "), 2).replace(
    /\d+/g,
    "0",
  );
  return createHash("sha256")
    .update(`${place}\n${same}`)
    .digest("hex")
    .slice(0, 16);
}

type Caught = {
  where: keyof typeof WHAT;
  error: string;
  // The file of the server it came from.
  file?: string;
  page: string | null;
  version: string;
  times: number;
};

// Who keeps the server's errors: the factories of Kobble's own repository
// that run in this process.
const keepers = new Set<(caught: Caught) => void>();

// The name of the file the error came from, the first one its stack names.
function fileOf(stack: string): string {
  const frame = stack.split("\n").find((line) => /:\d+:\d+\)?$/.test(line));
  const at = frame?.trim().split(" ").at(-1) ?? "";
  return basename(at.split(":").slice(0, -2).join(":"));
}

// An error of the server nobody caught: kept where Kobble is worked on.
export function caughtByServer(error: unknown): void {
  if (keepers.size === 0) return;
  const known = error instanceof Error ? error : null;
  const caught: Caught = {
    where: "server",
    error: known ? `${known.name}: ${known.message}` : String(error),
    file: fileOf(known?.stack ?? ""),
    page: null,
    version: CORE_VERSION,
    times: 1,
  };
  for (const keep of keepers) keep(caught);
}

const projectNames = (project: string): string[] => [
  basename(project),
  ...listProjects(kobbleHome()).flatMap((one) => [
    one.name,
    basename(one.folder),
  ]),
];

// The Kobble before this one ended without saying why: told once the
// Signals are served.
function tellEndedUnknown(
  tell: (caught: Caught) => void,
  afterMs = 5000,
): NodeJS.Timeout | null {
  const known = endedUnknown();
  if (known === null) return null;
  const timer = setTimeout(() => {
    tell({
      where: "server",
      error: `Kobble ended without saying why: ${known}`,
      page: null,
      version: CORE_VERSION,
      times: 1,
    });
  }, afterMs);
  timer.unref();
  return timer;
}

// A factory's part in it: the page's route, and the server's errors while
// it runs. Only Kobble's own repository keeps any, and never a copy that
// runs only to be tried.
export function ownErrorsOf(options: {
  project: string;
  signals: () => SignalsPlug | null;
  changed: () => void;
  env?: NodeJS.ProcessEnv;
  tellAfterMs?: number;
}): { routes: Record<string, Route>; close: () => void } {
  const env = options.env ?? process.env;
  const counts = () =>
    !isTrial(env) &&
    !env["FACTORY_TRY_CARD"] &&
    isKobbleSource(options.project);

  async function keep(caught: Caught): Promise<boolean> {
    const signals = options.signals();
    if (!signals?.caught || !counts() || !counted(caught.error)) return false;
    const error = cleaned(caught.error, projectNames(options.project));
    // Cards and sketches run in the same frame: one mistake, one signal.
    const place =
      caught.where === "card" || caught.where === "sketch"
        ? "frame"
        : `${caught.where} ${caught.file ?? ""}`;
    const kept = await signals.caught({
      key: keyOf(place, error),
      title: WHAT[caught.where],
      error,
      version: caught.version,
      page: caught.page,
      times: caught.times,
    });
    if (kept) options.changed();
    return kept;
  }

  // Never an error of its own: it would come straight back here.
  const fromServer = (caught: Caught) => {
    void keep(caught).catch((error: unknown) => {
      process.stderr.write(`An error was not kept: ${String(error)}\n`);
    });
  };
  keepers.add(fromServer);
  const told = tellEndedUnknown(fromServer, options.tellAfterMs);
  return {
    routes: {
      "POST /api/kobble/own-error": async (body) => {
        const report = reportSchema.parse(body);
        const page = PAGES[report.page] ?? null;
        return { kept: await keep({ ...report, page }) };
      },
    },
    close: () => {
      if (told) clearTimeout(told);
      keepers.delete(fromServer);
    },
  };
}
