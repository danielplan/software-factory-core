import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import type { Claude, ReleaseNotes } from "@software-factory/core";

import type { Cli } from "../src/github-cli.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { slotFillers } from "../src/plugs/extension.ts";
import { Refused } from "../src/refused.ts";
import {
  releasesRoutes,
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

const request = (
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

type World = {
  tags: string[];
  releases: object[];
  requests: ReturnType<typeof request>[];
  // The commits after the last tag.
  after: string[];
  issues: { number: number; labels: { name: string }[] }[];
  // Files on the main branch, by path.
  files?: Record<string, string>;
  refuse?: string;
};

type Said = (
  out: unknown,
  code?: number,
  err?: string,
) => Promise<{ code: number; out: string; err: string }>;

// GitHub's API: the tags, the commits after a tag, a file on main, the
// releases.
function api(world: World, path: string, said: Said) {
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
      if (first === "pr") return said(world.requests);
      if (first === "issue") return said(world.issues);
      const path = args[1] ?? "";
      if (second === "api" || first === "api") return api(world, path, said);
      return said("", 1, `unexpected ${args.join(" ")}`);
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  return { cli, asked };
}

type Reply = { act: boolean; why: string; notes?: ReleaseNotes };

function kobold(reply: Reply | "fails") {
  const seen: string[] = [];
  const claude: Claude = {
    run: (options) => {
      seen.push(options.prompt);
      return Promise.resolve(
        reply === "fails"
          ? { ok: false, text: "", error: "no" }
          : { ok: true, text: `Here: ${JSON.stringify(reply)}` },
      );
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
const empty = (): World => ({
  tags: [],
  releases: [],
  requests: [],
  after: [],
  issues: [],
});

function routesOf(
  world: World,
  reply: Parameters<typeof kobold>[0],
  connected = true,
) {
  const { cli, asked } = github(world);
  const { claude, seen } = kobold(reply);
  const told: string[] = [];
  const addOn = githubAddOn(cli);
  const slots = slotFillers([addOn]);
  const routes = releasesRoutes({
    project: project(connected),
    boards: slots.tasks,
    hosts: slots.code,
    extensions: [addOn.extension],
    claude,
    changed: (what) => told.push(what),
  });
  const get = () =>
    (
      routes["GET /api/releases"] as (
        b: unknown,
        u: URL,
      ) => Promise<ReleasesView>
    )(null, url);
  const post = (number: unknown) =>
    (routes["POST /api/releases"] as (b: unknown, u: URL) => Promise<unknown>)(
      { number },
      url,
    );
  const prepare = () =>
    (
      routes["POST /api/releases/prepare"] as (
        b: unknown,
        u: URL,
      ) => Promise<{
        next: string | null;
        why: string | null;
        declared: string | null;
        notes: ReleaseNotes | null;
      }>
    )({}, url);
  return { get, post, prepare, asked, told, seen };
}

test("reading the page asks no kobold; Prepare does, and the page then shows its number", async () => {
  const world = { ...empty(), requests: [request(2), request(1)] };
  const { get, prepare, seen, told } = routesOf(world, {
    act: true,
    why: "Because.",
  });
  const before = await get();
  assert.ok(before.connected);
  assert.equal(before.coming.next, null);
  assert.equal(before.coming.why, null);
  assert.equal(seen.length, 0, "no kobold before Prepare");
  assert.deepEqual(await prepare(), {
    next: "0.1.0",
    why: "Because.",
    declared: null,
    notes: null,
  });
  assert.deepEqual(told, ["releases"]);
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, null);
  assert.deepEqual(
    view.coming.merged.map((one) => one.number),
    [1, 2],
  );
  assert.equal(view.coming.next, "0.1.0");
  assert.equal(view.coming.why, "Because.");
  assert.deepEqual(view.past, []);
  assert.equal(seen.length, 1);
});

test("only pull requests merged after the last tag are listed, typed by their card's label", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.4.2", "v1.4.1", "release-9.0.0"],
    releases: [
      {
        tag_name: "v1.4.2",
        body: '<!-- software-factory:why "Only fixes" -->\n## Fixes\n',
        published_at: "2026-11-01T10:00:00Z",
        html_url: "https://github.com/acme/shop/releases/tag/v1.4.2",
        draft: false,
      },
      {
        tag_name: "release-9.0.0",
        body: "x",
        published_at: "2026-10-01T10:00:00Z",
        html_url: "u",
        draft: false,
      },
    ],
    // 1 was released before; 2 and 3 came after; 4 has no merge commit.
    requests: [
      request(1),
      request(2, { title: "Fix the header" }),
      request(3, { labels: [{ name: "type: bug" }] }),
      request(4, { mergeCommit: null }),
    ],
    after: ["sha2", "sha3"],
    issues: [{ number: 102, labels: [{ name: "type: feature" }] }],
  };
  const { get, prepare, seen, asked } = routesOf(world, {
    act: false,
    why: "Only fixes and improvements since 1.4.2",
  });
  await prepare();
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, "1.4.2");
  assert.deepEqual(
    view.coming.merged.map((one) => [one.number, one.type]),
    [
      [2, "feature"],
      [3, "bug"],
    ],
  );
  assert.equal(view.coming.next, "1.4.3");
  assert.deepEqual(view.past, [
    {
      number: "1.4.2",
      date: "2026-11-01T10:00:00Z",
      url: "https://github.com/acme/shop/releases/tag/v1.4.2",
      why: "Only fixes",
      notes: { en: "## Fixes" },
    },
  ]);
  assert.ok(
    asked.some((args) =>
      args.some((one) => one.endsWith("compare/v1.4.2...main")),
    ),
  );
  assert.equal(seen.length, 1);
  await prepare();
  await get();
  assert.equal(seen.length, 1, "the same work is judged once");
});

test("something to act on raises the middle number", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { get, prepare } = routesOf(world, {
    act: true,
    why: "Something changes for people: x",
  });
  await prepare();
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.coming.next, "1.5.0");
});

test("nothing new since the last release: an empty list, no kobold asked, nothing to release", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(1)],
    after: [],
  };
  const { get, post, prepare, seen } = routesOf(world, "fails");
  const view = await get();
  assert.ok(view.connected);
  assert.deepEqual(view.coming.merged, []);
  assert.equal(view.coming.why, null);
  await assert.rejects(prepare(), /Nothing was merged since 1.4.3/);
  assert.equal(seen.length, 0);
  await assert.rejects(post("1.4.4"), /Nothing was merged since 1.4.3/);
});

test("when the kobold cannot judge, Prepare suggests the next patch without a reason", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { prepare } = routesOf(world, "fails");
  assert.deepEqual(await prepare(), {
    next: "1.4.4",
    why: null,
    declared: null,
    notes: null,
  });
});

test("Release now makes the tag on the main branch and the release with its notes, and tells the page", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [
      request(5, {
        title: "Crash on empty cart",
        labels: [{ name: "type: bug" }],
      }),
    ],
    after: ["sha5"],
  };
  const { post, prepare, asked, told, seen } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await prepare();
  assert.deepEqual(await post(" 1.4.4 "), { number: "1.4.4" });
  assert.equal(seen.length, 1, "Release now asks no kobold again");
  const create = asked.find((args) => args[0] === "release");
  assert.ok(create);
  assert.deepEqual(create.slice(0, 8), [
    "release",
    "create",
    "v1.4.4",
    "--repo",
    "acme/shop",
    "--target",
    "main",
    "--title",
  ]);
  assert.equal(create[8], "1.4.4");
  assert.equal(create[9], "--notes");
  assert.equal(
    create[10],
    [
      '<!-- software-factory:why "Only fixes" -->',
      "- Fixed: **Crash on empty cart**",
      "",
      "Pull requests: [#5](https://github.com/acme/shop/pull/5)",
      "",
    ].join("\n"),
  );
  assert.deepEqual(told, ["releases", "releases"]);
});

test("a number that is wrong, not higher or already a tag is refused before anything is made", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { post, asked } = routesOf(world, { act: false, why: "Only fixes" });
  await assert.rejects(post("one"), /not a release number/);
  await assert.rejects(post("1.4.3"), /already/);
  await assert.rejects(post("1.2.0"), /not higher/);
  await assert.rejects(post(undefined), /Say which number/);
  assert.ok(!asked.some((args) => args[0] === "release"));
});

test("a refusal from GitHub comes back as a plain refusal", async () => {
  const world = {
    ...empty(),
    requests: [request(5)],
    refuse: "HTTP 403: Resource not accessible",
  };
  const { post, told } = routesOf(world, { act: false, why: "x" });
  await assert.rejects(post("0.1.0"), (error) => {
    assert.ok(error instanceof Refused);
    assert.match(error.message, /Resource not accessible/);
    return true;
  });
  assert.deepEqual(told, []);
});

test("without a connected repository the Settings message comes back", async () => {
  const { get, post } = routesOf(empty(), "fails", false);
  const view = await get();
  assert.ok(!view.connected);
  assert.match(
    view.problem,
    /Connect one in \[Settings\]\(\/settings\), under Where work is tracked\./,
  );
  await assert.rejects(post("1.0.0"), /Connect one in \[Settings\]/);
});

test("Prepare drafts the notes in English, Italian and German; Release now folds them into one text", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5, { labels: [{ name: "type: feature" }] })],
    after: ["sha5"],
  };
  const notes: ReleaseNotes = {
    en: [{ kind: "New", title: "Export.", text: "Save the list." }],
    it: [{ kind: "New", title: "Esporta.", text: "Salva la lista." }],
    de: [{ kind: "New", title: "Export.", text: "Liste speichern." }],
  };
  const { get, post, prepare, asked, seen } = routesOf(world, {
    act: false,
    why: "Only new things",
    notes,
  });
  assert.deepEqual((await prepare()).notes, notes);
  const view = await get();
  assert.ok(view.connected);
  assert.deepEqual(view.coming.notes, notes);
  await post("1.4.4");
  assert.equal(seen.length, 1);
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.match(
    body,
    /^<!-- software-factory:why "Only new things" -->\n- New: \*\*Export\.\*\* Save the list\.\n\nPull requests: /,
  );
  assert.match(
    body,
    /<details lang="it">\n<summary>Italiano<\/summary>\n\n- New: \*\*Esporta\.\*\* Salva la lista\./,
  );
  assert.match(body, /<details lang="de">/);
});

test("Release now after a restart asks the kobold for the notes then", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { post, seen, asked } = routesOf(world, {
    act: false,
    why: "Only fixes",
    notes: { en: [{ kind: "Changed", title: "Faster.", text: "" }] },
  });
  await post("1.4.4");
  assert.equal(seen.length, 1);
  assert.match(
    String(asked.find((args) => args[0] === "release")?.[10]),
    /- Changed: \*\*Faster\.\*\*\n/,
  );
});

test("past releases give their notes by language", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.0.0"],
    releases: [
      {
        tag_name: "v1.0.0",
        body: '- New: **A.** B.\n\n<details lang="it">\n<summary>Italiano</summary>\n\n- New: **A it.** B.\n\n</details>\n',
        published_at: "2026-11-01T10:00:00Z",
        html_url: "u",
        draft: false,
      },
      {
        tag_name: "v1.1.0",
        body: "draft",
        published_at: null,
        html_url: "u",
        draft: true,
      },
    ],
  };
  const { get } = routesOf(world, "fails");
  const view = await get();
  assert.ok(view.connected);
  assert.deepEqual(
    view.past.map((one) => one.notes),
    [{ en: "- New: **A.** B.", it: "- New: **A it.** B." }],
  );
});

test("the code's version, when ahead of the last release, is the number, and the kobold's reason only shows when it fits", async () => {
  const world: World = {
    ...empty(),
    tags: ["v0.15.5"],
    requests: [request(5)],
    after: ["sha5"],
    files: {
      "package.json": JSON.stringify({ name: "core", private: true }),
      "packages/core/src/version.ts": 'export const CORE_VERSION = "0.15.6";\n',
    },
  };
  const { get, post, prepare, asked, seen } = routesOf(world, {
    act: true,
    why: "Something changes for people: x",
  });
  const answer = await prepare();
  assert.equal(answer.next, "0.15.6", "not 0.16.0: the code says 0.15.6");
  assert.equal(answer.why, null, "a reason for a minor is not shown");
  assert.match(
    String(seen[0]),
    /The code already says the next version is 0\.15\.6\./,
  );
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.coming.next, "0.15.6");
  assert.equal(view.coming.declared, "0.15.6");
  assert.equal(view.coming.why, null);
  await assert.rejects(
    post("0.16.0"),
    /The code says the next version is 0\.15\.6/,
  );
  assert.ok(!asked.some((args) => args[0] === "release"));
  await post("0.15.6");
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.doesNotMatch(body, /software-factory:why/);
});

test("a version in the code that is not ahead of the last release leaves the number to the tags; reading the page soon again reads the code once", async () => {
  const world: World = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
    files: { "package.json": JSON.stringify({ version: "1.4.3" }) },
  };
  const { get, prepare, asked } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  const reads = () => asked.filter((a) => a.join(" ").includes("/contents/"));
  await get();
  await get();
  assert.equal(reads().length, 2, "the two files, read once");
  assert.deepEqual(await prepare(), {
    next: "1.4.4",
    why: "Only fixes",
    declared: null,
    notes: null,
  });
  assert.equal(reads().length, 4, "Prepare reads the code again");
});

test("a number the team types that goes up another way gets no kobold's reason on the release", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { post, prepare, asked } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await prepare();
  await post("1.5.0");
  const body = String(asked.find((args) => args[0] === "release")?.[10]);
  assert.doesNotMatch(body, /software-factory:why/);
});

test("after Release the page shows the new last release and no number of the one made", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5)],
    after: ["sha5"],
  };
  const { get, post, prepare } = routesOf(world, {
    act: false,
    why: "Only fixes",
  });
  await prepare();
  await post("1.4.4");
  // Nothing was merged since the new tag.
  world.after = [];
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.last, "1.4.4");
  assert.equal(view.coming.next, null);
  assert.deepEqual(view.coming.merged, []);
});
