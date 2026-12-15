import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { listProjects } from "@software-factory/core";

import { PAGE_HEADER } from "../src/app/presser.ts";
import { startHub } from "../src/app/hub/start.ts";

// One Kobble for several projects: each keeps its own records and its own
// factory; the page and its address are shared.

const standIns = {
  cli: {
    run: () => Promise.resolve({ code: 1, out: "", err: "" }),
    start: () => ({ answer: () => {}, done: Promise.resolve(1) }),
  },
};
const claude = { run: () => Promise.resolve({ ok: true, text: "" }) };

function aHome() {
  return mkdtempSync(join(tmpdir(), "hub-home-"));
}

// A project with a factory and these signals (one text each, all new).
function aProject(name: string, signals: string[]): string {
  const folder = join(mkdtempSync(join(tmpdir(), "hub-project-")), name);
  const factory = join(folder, "factory");
  mkdirSync(join(factory, "kobble", "signals"), { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({ name, extensions: ["signals"] }),
  );
  signals.forEach((text, index) => {
    const id = `S-${String(index + 1).padStart(4, "0")}`;
    writeFileSync(
      join(factory, "kobble", "signals", `${id}.json`),
      JSON.stringify({
        id,
        type: "request",
        source: "app",
        sourceId: null,
        customer: null,
        persona: null,
        at: "2026-12-01T10:00:00.000Z",
        text,
        status: "new",
        to: null,
        already: null,
      }),
    );
  });
  return folder;
}

async function hub(
  options: Partial<Parameters<typeof startHub>[0]> & { home: string },
) {
  const started = await startHub({
    port: 0,
    page: null,
    factory: { claude },
    standIns,
    fetcher: () => Promise.resolve(),
    ...options,
  });
  assert.ok(started.ok, JSON.stringify(started));
  return started;
}

type Listed = {
  projects: {
    id: string;
    name: string;
    running: boolean;
    setup: boolean;
    signals: number;
    building: number;
    problem: string | null;
  }[];
  opening: string | null;
};

const asked = async (address: string, path: string) =>
  (await fetch(`${address}${path}`)).json() as Promise<unknown>;

const pressed = (address: string, path: string, body: unknown) =>
  fetch(`${address}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", [PAGE_HEADER]: "1" },
    body: JSON.stringify(body),
  });

test("the factory a team uses today becomes the first project, with its data as it was", async () => {
  const home = aHome();
  const shop = aProject("shop", ["Add a gift wrap option"]);
  assert.deepEqual(listProjects(home), []);
  const started = await hub({ home, open: shop });
  assert.deepEqual(
    listProjects(home).map((one) => [one.name, one.folder]),
    [["shop", shop]],
  );
  const listed = (await asked(started.address, "/api/projects")) as Listed;
  assert.equal(listed.opening, listed.projects[0]?.id);
  assert.equal(listed.projects[0]?.running, true);
  // Its records are as they were, found with no project said.
  const signals = (await asked(started.address, "/api/state")) as {
    mode: string;
    company: { name: string };
  };
  assert.equal(signals.mode, "factory");
  assert.equal(signals.company.name, "shop");
  assert.ok(
    existsSync(join(shop, "factory", "kobble", "signals", "S-0001.json")),
  );
  await started.stop();
});

test("two projects keep their own signals; switching shows each one's own", async () => {
  const home = aHome();
  const shop = aProject("shop", ["Add a gift wrap option", "Pay by invoice"]);
  const portal = aProject("portal", ["Sign in with a link"]);
  const first = await hub({ home, open: shop });
  const portalId = (
    (await (
      await pressed(first.address, "/api/projects/add", { folder: portal })
    ).json()) as { id: string }
  ).id;
  const shopId = first.opening?.id ?? "";
  const listed = (await asked(first.address, "/api/projects")) as Listed;
  const badges = Object.fromEntries(
    listed.projects.map((one) => [one.name, one.signals]),
  );
  assert.deepEqual(badges, { shop: 2, portal: 1 });
  const read = async (id: string) =>
    (await asked(first.address, `/api/kobble/signals?project=${id}`)) as {
      signals?: { text: string }[];
    };
  const texts = async (id: string) =>
    ((await read(id)).signals ?? [])
      .map((one) => one.text)
      .toSorted((a, b) => a.localeCompare(b));
  assert.deepEqual(await texts(shopId), [
    "Add a gift wrap option",
    "Pay by invoice",
  ]);
  assert.deepEqual(await texts(portalId), ["Sign in with a link"]);
  // The header names a project as well as the address does.
  const byHeader = await fetch(`${first.address}/api/state`, {
    headers: { "x-kobble-project": portalId },
  });
  assert.equal(
    ((await byHeader.json()) as { company: { name: string } }).company.name,
    "portal",
  );
  await first.stop();
});

test("a project stopped waits to be started, and the other keeps running", async () => {
  const home = aHome();
  const shop = aProject("shop", []);
  const portal = aProject("portal", []);
  const started = await hub({ home, open: shop });
  const portalId = (
    (await (
      await pressed(started.address, "/api/projects/add", { folder: portal })
    ).json()) as { id: string }
  ).id;
  const shopId = started.opening?.id ?? "";
  await pressed(started.address, "/api/projects/stop", { id: portalId });
  let listed = (await asked(started.address, "/api/projects")) as Listed;
  assert.deepEqual(
    listed.projects.map((one) => [one.name, one.running]),
    [
      ["shop", true],
      ["portal", false],
    ],
  );
  const gone = await fetch(`${started.address}/api/state?project=${portalId}`);
  assert.equal(gone.status, 503);
  assert.equal(
    (await fetch(`${started.address}/api/state?project=${shopId}`)).status,
    200,
  );
  // A stopped project stays stopped when Kobble starts again.
  await started.stop();
  const again = await hub({ home, open: shop });
  listed = (await asked(again.address, "/api/projects")) as Listed;
  assert.deepEqual(
    listed.projects.map((one) => [one.name, one.running]),
    [
      ["shop", true],
      ["portal", false],
    ],
  );
  await pressed(again.address, "/api/projects/start", { id: portalId });
  listed = (await asked(again.address, "/api/projects")) as Listed;
  assert.equal(listed.projects[1]?.running, true);
  await again.stop();
});

test("a folder without a factory is a project that starts setting one up", async () => {
  const home = aHome();
  const shop = aProject("shop", []);
  const bare = join(mkdtempSync(join(tmpdir(), "hub-project-")), "bare");
  mkdirSync(bare);
  const started = await hub({ home, open: shop });
  await pressed(started.address, "/api/projects/add", { folder: bare });
  const listed = (await asked(started.address, "/api/projects")) as Listed;
  const added = listed.projects.find((one) => one.name === "bare");
  assert.ok(added);
  assert.equal(added.setup, true);
  assert.equal(added.running, true);
  const state = (await asked(
    started.address,
    `/api/state?project=${added.id}`,
  )) as { mode: string };
  assert.equal(state.mode, "setup");
  await started.stop();
});

test("a repository from a link is fetched into Kobble's projects folder and added", async () => {
  const home = aHome();
  const fetched: string[] = [];
  const started = await hub({
    home,
    fetcher: (url, folder) => {
      fetched.push(url);
      mkdirSync(join(folder, "factory"), { recursive: true });
      writeFileSync(
        join(folder, "factory", "factory.json"),
        JSON.stringify({ name: "Fetched" }),
      );
      return Promise.resolve();
    },
  });
  const listed = (await asked(started.address, "/api/projects")) as Listed;
  assert.deepEqual(listed.projects, []);
  const answer = await pressed(started.address, "/api/projects/add", {
    link: "https://github.com/acme/shop",
  });
  assert.equal(answer.status, 200);
  assert.deepEqual(fetched, ["https://github.com/acme/shop.git"]);
  const [project] = listProjects(home);
  assert.ok(project);
  assert.equal(project.folder, join(home, "projects", "acme-shop"));
  assert.equal(project.name, "shop");
  const refused = await pressed(started.address, "/api/projects/add", {
    link: "https://example.com/acme/shop",
  });
  assert.equal(refused.status, 409);
  await started.stop();
});

test("what the page may press: only its own page presses; a missing folder is refused in words", async () => {
  const home = aHome();
  const started = await hub({ home, open: aProject("shop", []) });
  const bare = await fetch(`${started.address}/api/projects/stop`, {
    method: "POST",
    body: "{}",
  });
  assert.equal(bare.status, 403);
  const missing = await pressed(started.address, "/api/projects/add", {
    folder: join(home, "nothing-here"),
  });
  assert.equal(missing.status, 409);
  assert.match(
    ((await missing.json()) as { error: string }).error,
    /no folder/i,
  );
  await started.stop();
});

test("what is private stays in its project, and what is general is the same in every one", async () => {
  const home = aHome();
  const shop = aProject("shop", []);
  const portal = aProject("portal", []);
  const started = await hub({ home, open: shop });
  const portalId = (
    (await (
      await pressed(started.address, "/api/projects/add", { folder: portal })
    ).json()) as { id: string }
  ).id;
  const shopId = started.opening?.id ?? "";
  // Private: the usage log is the team's choice in its own project.
  const set = await pressed(
    started.address,
    `/api/settings?project=${portalId}`,
    { group: "usage-log", values: { FACTORY_USAGE_LOG: "on" } },
  );
  assert.equal(set.status, 200);
  const teamFile = (folder: string) => join(folder, "factory", "team.env");
  assert.match(readFileSync(teamFile(portal), "utf8"), /FACTORY_USAGE_LOG=on/);
  assert.equal(existsSync(teamFile(shop)), false);
  // General: the language chosen in one project is the language of all.
  await pressed(started.address, `/api/language?project=${portalId}`, {
    choice: "de",
  });
  for (const id of [shopId, portalId])
    assert.deepEqual(
      await asked(started.address, `/api/language?project=${id}`),
      { choice: "de" },
    );
  await pressed(started.address, `/api/language?project=${shopId}`, {
    choice: "browser",
  });
  await started.stop();
});

test("the folders of this computer can be listed, saying which are repositories or have a factory", async () => {
  const home = aHome();
  const parent = mkdtempSync(join(tmpdir(), "hub-folders-"));
  mkdirSync(join(parent, "shop", ".git"), { recursive: true });
  mkdirSync(join(parent, "portal", "factory"), { recursive: true });
  writeFileSync(join(parent, "portal", "factory", "factory.json"), "{}");
  mkdirSync(join(parent, ".hidden"));
  mkdirSync(join(parent, "notes"));
  const started = await hub({ home });
  const listing = (await asked(
    started.address,
    `/api/projects/folders?path=${encodeURIComponent(parent)}`,
  )) as {
    path: string;
    folders: { name: string; repository: boolean; factory: boolean }[];
  };
  assert.deepEqual(
    listing.folders.map((one) => [one.name, one.repository, one.factory]),
    [
      ["notes", false, false],
      ["portal", false, true],
      ["shop", true, false],
    ],
  );
  const missing = await fetch(
    `${started.address}/api/projects/folders?path=${encodeURIComponent(join(parent, "nowhere"))}`,
  );
  assert.equal(missing.status, 409);
  await started.stop();
});

test("each project has its own look, and the files its theme names come from the same project", async () => {
  const home = aHome();
  const shop = aProject("shop", []);
  const portal = aProject("portal", []);
  writeFileSync(
    join(portal, "factory", "theme.css"),
    ':root { --logo: url("/api/theme/file?path=logo.svg"); }\n',
  );
  const started = await hub({ home, open: shop });
  const portalId = (
    (await (
      await pressed(started.address, "/api/projects/add", { folder: portal })
    ).json()) as { id: string }
  ).id;
  const plain = await (
    await fetch(
      `${started.address}/theme.css?project=${started.opening?.id ?? ""}`,
    )
  ).text();
  assert.doesNotMatch(plain, /--logo/);
  const own = await (
    await fetch(`${started.address}/theme.css?project=${portalId}`)
  ).text();
  assert.match(
    own,
    new RegExp(`/api/theme/file\\?project=${portalId}&path=logo.svg`),
  );
  await started.stop();
});

test("a page's stream of changes reaches it through the hub, for the project it names", async () => {
  const home = aHome();
  const started = await hub({ home, open: aProject("shop", []) });
  const stream = await fetch(
    `${started.address}/api/events?project=${started.opening?.id ?? ""}`,
  );
  assert.equal(stream.headers.get("content-type"), "text/event-stream");
  const reader = stream.body?.getReader();
  assert.ok(reader);
  const first = new TextDecoder().decode((await reader.read()).value);
  assert.match(first, /: connected/);
  await reader.cancel();
  await started.stop();
});
