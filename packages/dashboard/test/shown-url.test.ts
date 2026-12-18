import assert from "node:assert/strict";
import { test } from "node:test";

import { shownUrl } from "../src/extensions/explorations/board/shown-url.ts";

const running = "http://127.0.0.1:5173";

test("a prototype opens on its page, with the variant and the state asked of it", () => {
  assert.equal(
    shownUrl(running, "/start", { variant: "B", state: "empty" }),
    "http://127.0.0.1:5173/start?variant=B&state=empty",
  );
  assert.equal(
    shownUrl(running, undefined, { variant: "", state: "" }),
    "http://127.0.0.1:5173/",
  );
});

test("a moment opens its own address in the running prototype, whatever the page opens on", () => {
  assert.equal(
    shownUrl(running, "/start", {
      variant: "",
      state: "",
      address: "/settings?tab=look&as=draft",
    }),
    "http://127.0.0.1:5173/settings?tab=look&as=draft",
  );
  // The variant still follows; the moment's own `?state=` is kept.
  assert.equal(
    shownUrl(running, "/start", {
      variant: "B",
      state: "",
      address: "/?as=draft&state=dark",
    }),
    "http://127.0.0.1:5173/?as=draft&state=dark&variant=B",
  );
});
