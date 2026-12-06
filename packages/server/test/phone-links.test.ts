import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, test } from "node:test";

import type { Board } from "@software-factory/core";

import { PhoneLinks } from "../src/extensions/explorations/phone-links.ts";
import { phoneAnswer } from "../src/extensions/explorations/phone-route.ts";
import {
  withValues,
  withVariantPhones,
} from "../src/extensions/explorations/variant-phones.ts";
import type { VersionRun } from "../src/prototypes/mode.ts";

// A prototype on the owner's phone follows the board: the phone's address
// carries the prototype's link, the phone asks which variant to show, and
// "Show on your phone" switches it.

const board = {
  things: [
    {
      kind: "prototype",
      key: "A",
      variants: ["A", "B"].map((key) => ({ key, name: "", difference: "" })),
    },
  ],
  links: [],
} as unknown as Board;

const run = {
  version: "A",
  state: "running",
  phone: { url: "exp://192.0.2.20:8081", qr: { size: 0, path: "" } },
} as unknown as VersionRun;

test("the phone's address carries the variant and the link, after /--/", () => {
  assert.equal(
    withValues("exp://192.0.2.20:8081", { variant: "B" }),
    "exp://192.0.2.20:8081/--/?variant=B",
  );
  assert.equal(
    withValues("exp://192.0.2.20:8081/--/x", { variant: "B" }),
    "exp://192.0.2.20:8081/--/x?variant=B",
  );
  assert.equal(withValues("odd", {}), "odd");
  const links = new PhoneLinks(() => {});
  const before = process.env.FACTORY_LAN_HOST;
  process.env.FACTORY_LAN_HOST = "192.0.2.20";
  links.serveAt("http://localhost:4300/api");
  try {
    const [made] = withVariantPhones([run], board, {
      exploration: "X-1",
      links,
    });
    const code = links.codeOf("X-1", "A");
    const link = `http://192.0.2.20:4300/api/kobble/explorations/phone/${code}`;
    assert.equal(
      made?.phones?.["B"]?.url,
      `exp://192.0.2.20:8081/--/?variant=B&factory=${encodeURIComponent(link)}`,
    );
    assert.equal(made.phoneLink, undefined);
  } finally {
    // Without this computer's address on the network, no link.
    delete process.env.FACTORY_LAN_HOST;
    assert.equal(links.addressOf("c"), null);
    if (before !== undefined) process.env.FACTORY_LAN_HOST = before;
  }
});

test("a phone opens on a variant, the board switches it, the phone hears it", async () => {
  let changes = 0;
  const now = { at: 1000 };
  const links = new PhoneLinks(
    () => (changes += 1),
    () => now.at,
  );
  const code = links.codeOf("X-1", "A");
  assert.equal(links.codeOf("X-1", "A"), code);
  assert.equal(links.view("X-1", "A"), null);

  links.opened(code, "B", "p1", "Anna’s iPhone");
  assert.deepEqual(links.view("X-1", "A"), {
    shows: "B",
    phones: ["Anna’s iPhone"],
  });
  assert.ok(changes >= 1);
  assert.deepEqual(await links.ask(code, -1, "p1", "Anna’s iPhone"), {
    variant: "B",
    turn: 1,
  });

  const waiting = links.ask(code, 1, "p1", "Anna’s iPhone");
  links.show("X-1", "A", "A");
  assert.deepEqual(await waiting, { variant: "A", turn: 2 });
  // Nothing new: answered after the hold, with what there is.
  assert.deepEqual(await links.ask(code, 2, "p1", "", 5), {
    variant: "A",
    turn: 2,
  });
  // A phone not heard from for a while no longer counts.
  now.at += 60_000;
  assert.equal(links.view("X-1", "A"), null);
  // An odd variant or an unknown code changes nothing.
  links.opened(code, "not a key!", "p1", "");
  links.opened("unknown-code", "B", "p1", "");
  assert.equal(await links.ask("unknown-code", 0, "p1", ""), null);
  assert.equal(links.knows(code), true);
  links.show("X-9", "A", "B");
  const held = links.ask(code, 2, "p1", "");
  links.close();
  assert.deepEqual(await held, { variant: "A", turn: 2 });
});

// The phone's own route, served as the factory serves it.
const links = new PhoneLinks(() => {});
const answer = phoneAnswer(() => links);
const server: Server = createServer((incoming, response) => {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  if (answer.matches(incoming, url))
    void answer.answer(incoming, response, url);
  else response.writeHead(404).end();
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/api/kobble/explorations/phone`;
after(() => {
  links.close();
  server.close();
});

test("the phone's route: opened, asked, and an ended link", async () => {
  assert.equal(answer.devices, true);
  const code = links.codeOf("X-2", "A");
  const opened = await fetch(`${base}/${code}/opened`, {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: JSON.stringify({ variant: "B", phone: "p2", name: "Phone" }),
  });
  assert.equal(opened.status, 200);
  assert.equal(opened.headers.get("access-control-allow-origin"), "*");
  const asked = await fetch(`${base}/${code}?turn=x&phone=p2&name=Phone`);
  assert.deepEqual(await asked.json(), { variant: "B", turn: 1 });
  const ended = await fetch(`${base}/abcdefghij?turn=0`);
  assert.equal(ended.status, 404);
  const other = await fetch(`${base}/${code}/elsewhere`);
  assert.equal(other.status, 404);
});
