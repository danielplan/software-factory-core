import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { test } from "node:test";

import { appToken, OWNER_TOKEN_FILE } from "../src/app-token.ts";
import { openInBrowser } from "../src/app/open-browser.ts";
import { pageDoor } from "../src/app/page-door.ts";
import { PAGE_HEADER } from "../src/app/presser.ts";
import { THIS_COMPUTER } from "../src/app/reach.ts";
import { aHome, aProject, hub } from "./hub-helpers.ts";

// Only a browser the owner let in presses the page's buttons (issue #1221):
// any other program on this computer may send the page's header, not its key.

const TICKET = /#let-in=(.+)$/;

async function started(opens = true) {
  const home = aHome();
  const shop = aProject("shop", ["Add a gift wrap option"]);
  const opened: string[] = [];
  const door = pageDoor(aHome(), {
    open: (address) => {
      opened.push(address);
      return Promise.resolve(opens);
    },
  });
  const kobble = await hub({
    home,
    open: shop,
    reach: { ...THIS_COMPUTER, door },
  });
  const ask = async (path: string, headers = {}, body?: unknown) => {
    const response = await fetch(`${kobble.address}${path}`, {
      headers,
      ...(body === undefined
        ? {}
        : { method: "POST", body: JSON.stringify(body) }),
    });
    const said = (await response.json()) as Record<string, unknown>;
    return { status: response.status, said };
  };
  return { shop, door, kobble, opened, ask };
}

const LANGUAGE = "/api/language";
const CHOICE = { choice: "it" };

// The language is the project's own route: the hub only passes it on, so its
// factory asks for the key itself.
test("the page's header alone presses nothing, in the hub and in a project", async () => {
  const { ask } = await started();
  for (const given of ["1", "", "a-guess"]) {
    const headers = { [PAGE_HEADER]: given };
    for (const path of [LANGUAGE, "/api/projects/add"])
      assert.equal((await ask(path, headers, CHOICE)).status, 403, path);
  }
  // What may be read is read as before.
  assert.equal((await ask("/api/state")).status, 200);
});

test("the owner's browser is opened with a ticket, and trades it once for the key", async () => {
  const { ask, opened, kobble, door } = await started();
  const page = { [PAGE_HEADER]: "1" };
  assert.deepEqual((await ask("/api/page/pressing", page)).said, {
    may: false,
  });
  const asked = await ask("/api/page/open", page, {});
  // Who asked learns only that it opened.
  assert.deepEqual(asked.said, { opened: true });
  assert.ok(opened[0]?.startsWith(`${kobble.address}/#let-in=`));
  const ticket = TICKET.exec(opened[0] ?? "")?.[1];
  const first = await ask("/api/page/let-in", page, { ticket });
  assert.deepEqual(first.said, { key: door.key() });
  assert.equal(
    (await ask("/api/page/let-in", page, { ticket })).status,
    403,
    "a ticket works once",
  );
  const mine = { [PAGE_HEADER]: door.key() };
  assert.deepEqual((await ask("/api/page/pressing", mine)).said, { may: true });
  assert.equal((await ask(LANGUAGE, mine, CHOICE)).status, 200);
});

test("without the ticket, or from another web page, nobody gets the key", async () => {
  const { ask, opened } = await started(false);
  const page = { [PAGE_HEADER]: "1" };
  for (const body of [{}, { ticket: "made-up" }, { ticket: 1 }])
    assert.equal((await ask("/api/page/let-in", page, body)).status, 403);
  // Another web page cannot send the header.
  assert.equal((await ask("/api/page/open", {}, {})).status, 403);
  assert.deepEqual(opened, []);
  // A computer without a screen says it could not.
  assert.deepEqual((await ask("/api/page/open", page, {})).said, {
    opened: false,
  });
});

// fetch does not let a test choose its Host; any other program can.
const openNaming = (address: string, host: string) =>
  new Promise<void>((resolve, reject) => {
    const asked = request(`${address}/api/page/open`, {
      method: "POST",
      headers: { host, [PAGE_HEADER]: "1" },
    });
    asked.on("response", (response) => {
      response.resume().on("end", resolve);
    });
    asked.on("error", reject);
    asked.end("{}");
  });

test("the owner's browser is only ever opened at Kobble's own port", async () => {
  const { opened, kobble } = await started();
  await openNaming(kobble.address, "localhost:1");
  await openNaming(kobble.address, "elsewhere.example:1");
  assert.equal(opened.length, 1);
  assert.ok(opened[0]?.startsWith(`${kobble.address}/#let-in=`), opened[0]);
});

test("the network's key is only for a browser that may press", async () => {
  const { ask, door } = await started();
  assert.equal((await ask("/api/lan")).status, 403);
  assert.equal((await ask("/api/lan", { [PAGE_HEADER]: "1" })).status, 403);
  const mine = { [PAGE_HEADER]: door.key() };
  assert.equal((await ask("/api/lan", mine)).status, 200);
});

test("the owner's assistant gets a link with the owner token, no other program", async () => {
  const { ask, shop, kobble } = await started();
  assert.equal(
    (await ask("/api/page/link", { [PAGE_HEADER]: "1" }, {})).status,
    403,
  );
  const token = appToken(join(shop, "factory"), false, OWNER_TOKEN_FILE);
  const owner = { authorization: `Bearer ${token}` };
  const link = String((await ask("/api/page/link", owner, {})).said.address);
  assert.ok(link.startsWith(`${kobble.address}/#let-in=`));
});

test("a Kobble that is only tried lets every page press", async () => {
  const home = aHome();
  const kobble = await hub({ home, open: aProject("shop", []) });
  const said = await fetch(`${kobble.address}/api/page/pressing`);
  assert.equal(((await said.json()) as { may: boolean }).may, true);
});

test("the key is kept for its owner only, and a ticket ends after two minutes", () => {
  const home = aHome();
  let now = 0;
  const door = pageDoor(home, { now: () => now });
  assert.equal(statSync(join(home, ".kobble", "page-key")).mode & 0o777, 0o600);
  // The same after a restart: a browser stays let in.
  assert.equal(pageDoor(home).key(), door.key());
  const late = door.ticket();
  now = 2 * 60_000 + 1;
  assert.equal(door.letIn(late), null);
  assert.equal(door.letIn(door.ticket()), door.key());
});

test(
  "without a screen no browser is opened",
  { skip: process.platform !== "linux" },
  async () => {
    assert.equal(await openInBrowser("http://localhost:1/", {}), false);
  },
);
