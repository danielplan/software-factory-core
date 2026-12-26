import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";

import type { Claude, ReleaseNotes } from "@software-factory/core";

import { Refused } from "../src/refused.ts";
import type { Cli } from "../src/github-cli.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { slotFillers } from "../src/plugs/extension.ts";
import {
  releasesExtension,
  type ReleasesView,
} from "../src/extensions/releases/routes.ts";

// The Releases page's routes with a stand-in GitHub CLI and a stand-in
// kobold: the coming release (no kobold asked until the team prepares it),
// the past ones, preparing a release and making one.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");
const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

type Request = {
  number: number;
  title: string;
  headRefName: string;
  mergeCommit: { oid: string } | null;
  labels: { name: string }[];
};

export const request = (
  number: number,
  more: Partial<Request> = {},
): Request & { body: string; url: string } => ({
  number,
  title: `Change ${String(number)}`,
  body: "",
  url: `https://github.com/acme/shop/pull/${String(number)}`,
  headRefName: `factory/issue-${String(number + 100)}`,
  mergeCommit: { oid: `sha${String(number)}` },
  labels: [],
  ...more,
});

export type World = {
  tags: string[];
  releases: object[];
  requests: ReturnType<typeof request>[];
  // The commits after the last tag.
  after: string[];
  issues: { number: number; labels: { name: string }[] }[];
  // Files on the main branch, by path.
  files?: Record<string, string>;
  refuse?: string;
  // The version pull request: the branches made (their files), the pull
  // requests opened, what GitHub does with them.
  branches?: Record<string, Record<string, string>>;
  pulls?: { number: number; branch: string; state: string }[];
  refuseMerge?: string;
  // Main keeps saying the old version after the merge (a slow or odd host).
  stale?: boolean;
  // While set, the kobold does not answer yet.
  held?: Promise<void>;
  // Run while the pull request is being merged.
  during?: () => Promise<void>;
};

type Said = (
  out: unknown,
  code?: number,
  err?: string,
) => Promise<{ code: number; out: string; err: string }>;

// GitHub's API: the tags, the commits after a tag, a file on main, the
// releases.
function api(world: World, args: string[], said: Said) {
  const path = args[1] ?? "";
  const branches = (world.branches ??= {});
  const heads = new RegExp("/git/ref/heads/(.+)$").exec(path)?.[1];
  if (heads === "main") return said("main-sha\n");
  if (heads !== undefined)
    return heads in branches ? said("old-sha\n") : said("", 1, "HTTP 404");
  if (path.endsWith("/git/refs") || path.includes("/git/refs/heads/")) {
    const branch =
      args.find((arg) => arg.startsWith("ref=refs/heads/"))?.slice(15) ??
      path.split("/git/refs/heads/")[1] ??
      "";
    branches[branch] = {};
    return said("");
  }
  if (args.includes("PUT")) {
    const file = /\/contents\/(.+)$/.exec(path)?.[1] ?? "";
    const text = Buffer.from(
      args.find((arg) => arg.startsWith("content="))?.slice(8) ?? "",
      "base64",
    ).toString("utf8");
    const branch = args.find((arg) => arg.startsWith("branch="))?.slice(7);
    const target = (branches[branch ?? ""] ??= {});
    target[file] = text;
    return said("");
  }
  if (args.includes(".sha")) return said("blob-sha\n");
  if (path.includes("matching-refs"))
    return said(world.tags.map((tag) => `refs/tags/${tag}`).join("\n"));
  if (path.includes("/compare/")) return said(world.after.join("\n"));
  const file = /\/contents\/(.+)\?ref=main$/.exec(path)?.[1];
  if (file !== undefined) {
    const text = world.files?.[file];
    return text === undefined ? said("", 1, "HTTP 404") : said(text);
  }
  if (path.includes("/releases")) return said(world.releases);
  return said("", 1, `unexpected api ${path}`);
}

// The pull requests: the listing of merged ones, the version pull request
// made, found by its branch, merged and read back.
function pulls(world: World, args: string[], said: Said) {
  const list = (world.pulls ??= []);
  const [, what] = args;
  if (what === "create") {
    const branch = args[args.indexOf("--head") + 1] ?? "";
    if (list.some((one) => one.branch === branch && one.state === "OPEN"))
      return said(
        "",
        1,
        `a pull request for branch "${branch}" already exists`,
      );
    list.push({ number: 600 + list.length, branch, state: "OPEN" });
    return said("");
  }
  if (what === "list" && args.includes("--head")) {
    const branch = args[args.indexOf("--head") + 1];
    return said(
      list
        .filter((one) => one.branch === branch)
        .map((one) => ({ ...one, url: "u", isDraft: false })),
    );
  }
  if (what === "merge") {
    const one = list.find((p) => String(p.number) === args[2]);
    return (async () => {
      await world.during?.();
      if (world.refuseMerge) return said("", 1, world.refuseMerge);
      if (one) one.state = "MERGED";
      if (!world.stale && one)
        world.files = { ...world.files, ...world.branches?.[one.branch] };
      return said("");
    })();
  }
  if (what === "view") return said({ mergeCommit: { oid: "merge-sha" } });
  return said(world.requests);
}

function github(world: World) {
  const asked: string[][] = [];
  const cli: Cli = {
    run: (args) => {
      asked.push(args);
      const said = (out: unknown, code = 0, err = "") =>
        Promise.resolve({
          code,
          out: typeof out === "string" ? out : JSON.stringify(out),
          err,
        });
      const [first, second] = args;
      if (first === "repo") return said("main\n");
      if (first === "release") {
        if (world.refuse) return said("", 1, world.refuse);
        // The tag is there once the release is made.
        if (args[2]) world.tags.push(args[2]);
        return said("");
      }
      if (first === "pr") return pulls(world, args, said);
      if (first === "issue") return said(world.issues);
      if (second === "api" || first === "api") return api(world, args, said);
      return said("", 1, `unexpected ${args.join(" ")}`);
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  return { cli, asked };
}

type Reply = { act: boolean; why: string; notes?: ReleaseNotes };

function kobold(reply: Reply | "fails", held: () => Promise<void>) {
  const seen: string[] = [];
  const claude: Claude = {
    run: async (options) => {
      seen.push(options.prompt);
      await held();
      return reply === "fails"
        ? { ok: false, text: "", error: "no" }
        : { ok: true, text: `Here: ${JSON.stringify(reply)}` };
    },
  };
  return { claude, seen };
}

function project(connected = true) {
  const folder = mkdtempSync(join(tmpdir(), "releases-"));
  made.push(folder);
  const root = join(folder, "factory");
  mkdirSync(root);
  cpSync(join(ACME, "factory", "factory.json"), join(root, "factory.json"));
  writeFileSync(
    join(root, "factory.json"),
    JSON.stringify({
      name: "Acme",
      about: "Sells tools.",
      tracker: connected ? "github" : "none",
      extensions: [],
      without: [],
      kits: [],
      products: ["shop"],
    }),
  );
  if (connected)
    writeFileSync(
      join(root, "board.json"),
      JSON.stringify({
        github: { repository: "acme/shop", board: 1, label: "*", stages: {} },
      }),
    );
  return folder;
}

const url = new URL("http://localhost/");
export const empty = (): World => ({
  tags: [],
  releases: [],
  requests: [],
  after: [],
  issues: [],
});

export function routesOf(
  world: World,
  reply: Parameters<typeof kobold>[0],
  connected = true,
) {
  const { cli, asked } = github(world);
  const { claude, seen } = kobold(reply, async () => {
    await world.held;
  });
  const told: string[] = [];
  const addOn = githubAddOn(cli);
  const slots = slotFillers([addOn]);
  const folder = project(connected);
  const releases = releasesExtension({
    project: folder,
    boards: slots.tasks,
    hosts: slots.code,
    extensions: [addOn.extension],
    claude,
    changed: (what) => told.push(what),
    pause: () => Promise.resolve(),
  });
  const call = async <T>(route: string, body: unknown) => {
    const found = releases.routes[route] as (b: unknown, u: URL) => Promise<T>;
    return found(body, url);
  };
  const get = () => call<ReleasesView>("GET /api/releases", null);
  // Parcel's two looks, which pack what both found.
  const pack = async () => {
    await releases.tick();
    await releases.tick();
  };
  const coming = async () => {
    const view = await get();
    if (!view.connected) throw new Refused(view.problem);
    return view.coming;
  };
  // Ship, as the page does it: a number of one's own is typed first, and
  // what is shown is named.
  const post = async (number: unknown) => {
    const shown = await coming();
    if (typeof number === "string" && number.trim() !== shown.next)
      await call("POST /api/releases/number", { number });
    const { seen: named } = await coming();
    return call("POST /api/releases", { number, seen: named });
  };
  return { get, post, pack, coming, call, asked, told, seen, folder };
}
