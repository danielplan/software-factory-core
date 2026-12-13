import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { test } from "node:test";

import { boardText } from "../src/extensions/explorations/board-things.ts";
import type { Photograph } from "../src/kobble/usage-pictures.ts";
import { ownThings } from "../src/extensions/explorations/own-things.ts";
import { addPage } from "../src/extensions/explorations/page-tool.ts";
import type { ExplorationTalks } from "../src/extensions/explorations/talks.ts";
import { photoOfPage } from "../src/extensions/explorations/web-pages.ts";
import {
  framingAllowed,
  mayFrameWith,
} from "../src/extensions/explorations/page-framing.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A web page on the board, put there by a person or by Doodle: the card is
// there at once, then its preview and a photo of the page as it looks on a
// computer come in the background, kept with the board's pictures. A page
// that cannot be photographed leaves the card as it was. No real browser:
// the photographer is a stand-in.

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const NOTHING = { title: null, site: null, image: null, icon: null };

// A photographer that "takes" the page by writing a few bytes, and says
// what it was asked.
function standInCamera() {
  const asked: { url: string; size: string }[] = [];
  const photograph: Photograph = (url, file, size) => {
    asked.push({ url, size });
    writeFileSync(file, PNG);
    return Promise.resolve();
  };
  return { photograph, asked };
}

function quietTalks() {
  const did: string[] = [];
  const talks = {
    personDid: (_id: string, words: string) => did.push(words),
  } as unknown as ExplorationTalks;
  return { talks, did };
}

async function until(done: () => boolean): Promise<void> {
  for (let tries = 0; tries < 100 && !done(); tries++)
    await new Promise((resolve) => setTimeout(resolve, 20));
}

test("a person's link gets a photo of its page at a computer's width, after its preview", async () => {
  const factory = await explorationsFactory();
  try {
    const camera = standInCamera();
    const { talks, did } = quietTalks();
    let changed = 0;
    const added = ownThings(
      {
        store: factory.store,
        talks,
        look: () => Promise.resolve({ ...NOTHING, title: "Electric cars" }),
        photograph: camera.photograph,
        frame: () => Promise.resolve(true),
        onChange: () => (changed += 1),
      },
      "X-1",
      { do: { act: "link", url: "https://cars.example.com/ev", x: 0, y: 0 } },
    );
    assert.ok("thing" in added);
    const card = () =>
      factory.store.board("X-1").things.find((t) => t.id === added.thing.id);
    await until(() => {
      const now = card();
      return now?.kind === "link" && now.page !== undefined;
    });
    const now = card();
    assert.ok(now?.kind === "link" && now.page);
    assert.equal(now.title, "Electric cars");
    assert.equal(now.framed, true);
    assert.ok(factory.store.ownFile("X-1", "pictures", now.page));
    assert.deepEqual(camera.asked, [
      { url: "https://cars.example.com/ev", size: "1440,900" },
    ]);
    // The preview, whether it may be framed, the photo.
    assert.equal(changed, 3);
    assert.equal(did.length, 1);
    // Doodle is told where to see the page.
    const exploration = factory.store.get("explorations", "X-1");
    assert.ok(exploration);
    assert.match(
      boardText(exploration, factory.store.board("X-1")),
      /cars\.example\.com\/ev \(read factory\/kobble\/explorations\/X-1\/pictures\/[\w-]+\.png to see the page as it looks on a computer\)/,
    );
  } finally {
    await factory.close();
  }
});

test("a page that refuses, is too slow or is on a private network gets no photo", async () => {
  const camera = standInCamera();
  assert.equal(
    await photoOfPage("https://printer.local/", camera.photograph),
    null,
  );
  assert.equal(
    await photoOfPage(["http", "192.168.0.4/"].join("://"), camera.photograph),
    null,
  );
  assert.deepEqual(camera.asked, []);
  assert.equal(
    await photoOfPage("https://example.com/", () =>
      Promise.reject(new Error("The page refused.")),
    ),
    null,
  );
  const never: Photograph = () => new Promise(() => undefined);
  assert.equal(await photoOfPage("https://example.com/", never, 30), null);
  // Nothing written: no photo.
  assert.equal(
    await photoOfPage("https://example.com/", () => Promise.resolve()),
    null,
  );
  assert.ok(await photoOfPage("https://example.com/", camera.photograph));
});

test("Doodle puts a web page on the board with what to look at; it is photographed in the background", async () => {
  const factory = await explorationsFactory();
  try {
    const camera = standInCamera();
    const said = addPage(
      {
        store: factory.store,
        look: () => Promise.resolve(NOTHING),
        frame: () => Promise.resolve(false),
        photograph: camera.photograph,
        onChange: () => undefined,
      },
      "X-1",
      {
        url: "https://www.cars.example.com/prices",
        lookFor: " The prices of the electric models ",
        from: "choice-1",
        label: "prices",
        group: "What it costs",
      },
    );
    assert.match(said, /Added link-\d+, linked from choice-1\./);
    const board = factory.store.board("X-1");
    const card = board.things.find((t) => t.kind === "link");
    assert.ok(card?.kind === "link");
    assert.equal(card.by, "kobold");
    assert.equal(card.place, null);
    assert.equal(card.site, "cars.example.com");
    assert.equal(card.lookFor, "The prices of the electric models");
    assert.equal(card.group, "What it costs");
    assert.ok(
      board.links.some((l) => l.from === "choice-1" && l.to === card.id),
    );
    await until(() =>
      factory.store
        .board("X-1")
        .things.some((t) => t.kind === "link" && t.page !== undefined),
    );
    assert.equal(camera.asked.length, 1);
    const done = factory.store
      .board("X-1")
      .things.find((t) => t.id === card.id);
    assert.ok(done?.kind === "link");
    assert.equal(done.framed, false);
    // Doodle reads why the card shows a photo, not the live page.
    const exploration = factory.store.get("explorations", "X-1");
    assert.ok(exploration);
    assert.match(
      boardText(exploration, factory.store.board("X-1")),
      /cars\.example\.com does not let other pages show it live, so the card shows a photo of it/,
    );
  } finally {
    await factory.close();
  }
});

test("Doodle's draw tool adds a web page: it adds the card at once, and the board says what to look at", async () => {
  // A page on a private network: neither read nor photographed, so no
  // browser and no web in the test.
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "draw",
          {
            kind: "page",
            url: "https://shop.local/prices",
            lookFor: "Their delivery prices",
          },
        ],
      ],
      reply: "I put their price page on the board.",
    },
  ]);
  try {
    assert.equal((await factory.press("/start", { id: "X-3" })).status, 200);
    const page = await factory.settled("X-3");
    const card = page.board.things.find((t) => t.kind === "link");
    assert.ok(card?.kind === "link");
    assert.equal(card.url, "https://shop.local/prices");
    assert.equal(card.lookFor, "Their delivery prices");
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /link-\d+ \(link\): shop\.local, on shop\.local, https:\/\/shop\.local\/prices; look at: Their delivery prices/,
    );
  } finally {
    await factory.close();
  }
});

test("a page may be framed unless its headers refuse it", () => {
  const allowed = (headers: Record<string, string>) =>
    framingAllowed(new Headers(headers));
  assert.equal(allowed({}), true);
  assert.equal(allowed({ "X-Frame-Options": "DENY" }), false);
  assert.equal(allowed({ "x-frame-options": "sameorigin" }), false);
  assert.equal(
    allowed({ "Content-Security-Policy": "frame-ancestors 'none'" }),
    false,
  );
  assert.equal(
    allowed({
      "Content-Security-Policy": "default-src 'self'; frame-ancestors 'self'",
    }),
    false,
  );
  assert.equal(
    allowed({
      "Content-Security-Policy": "frame-ancestors https://partner.example",
    }),
    false,
  );
  assert.equal(
    allowed({ "Content-Security-Policy": "frame-ancestors *; img-src *" }),
    true,
  );
  assert.equal(
    allowed({ "Content-Security-Policy": "default-src 'self'" }),
    true,
  );
});

test("the page is asked once; private, failing and moved-away pages are not framed", async () => {
  const asked: string[] = [];
  const answering =
    (
      headers: Record<string, string>,
      more: { status?: number; url?: string } = {},
    ) =>
    (url: string) => {
      asked.push(url);
      const answer = new Response("<html></html>", {
        status: more.status ?? 200,
        headers,
      });
      if (more.url) Object.defineProperty(answer, "url", { value: more.url });
      return Promise.resolve(answer);
    };
  assert.equal(await mayFrameWith(answering({}))("https://example.com/"), true);
  assert.equal(
    await mayFrameWith(answering({ "X-Frame-Options": "DENY" }))(
      "https://example.com/",
    ),
    false,
  );
  assert.equal(
    await mayFrameWith(answering({}, { status: 404 }))("https://example.com/"),
    false,
  );
  assert.equal(
    await mayFrameWith(answering({}, { url: "https://router.local/" }))(
      "https://example.com/",
    ),
    false,
  );
  assert.equal(
    await mayFrameWith(() => Promise.reject(new Error("timed out")))(
      "https://example.com/",
    ),
    false,
  );
  assert.equal(asked.length, 4);
  assert.equal(
    await mayFrameWith(answering({}))("https://printer.local/"),
    false,
  );
  // A private address is never asked.
  assert.equal(asked.length, 4);
});
