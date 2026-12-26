import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Photograph } from "../src/kobble/usage-pictures.ts";
import {
  checkStates,
  statesReport,
} from "../src/extensions/explorations/state-check.ts";

// The factory opens every state of a prototype in a fresh browser (decision
// 0102): what does not open, what looks the same, and what changes when the
// first is opened again are refused, each saying which state.

const moments = [
  { name: "First screen, light", opens: "/start?as=draft" },
  { name: "First screen, dark", opens: "/start?as=draft&state=dark" },
  { name: "Settings, Appearance", opens: "/settings" },
];

const folder = () => join(mkdtempSync(join(tmpdir(), "states-")), "pictures");

// A browser that draws what its page says: the address, or what `show`
// answers for it (a count of the times it was opened, say).
function browser(show: (address: string, times: number) => string = (a) => a) {
  const opened = new Map<string, number>();
  const photograph: Photograph = (address, file) => {
    const times = (opened.get(address) ?? 0) + 1;
    opened.set(address, times);
    writeFileSync(file, show(address, times));
    return Promise.resolve();
  };
  return { photograph, opened };
}

const on = (
  more: Partial<Parameters<typeof checkStates>[0]> & { photograph: Photograph },
) => ({
  url: "http://127.0.0.1:5173",
  size: "1440,900",
  folder: folder(),
  moments,
  opens: () => Promise.resolve(true),
  ...more,
});

test("states that open, look different and open the same again have no problem", async () => {
  const { photograph } = browser();
  const checked = await checkStates(on({ photograph }));
  assert.deepEqual(checked.problems, []);
  assert.equal(checked.pictures.length, 3);
  for (const one of checked.pictures)
    assert.ok(readFileSync(one.file).length > 0);
  assert.match(
    statesReport(checked),
    /every address in a fresh browser; each opens/,
  );
});

test("a state that does not open is named", async () => {
  const { photograph } = browser();
  const checked = await checkStates(
    on({
      photograph,
      opens: (address) => Promise.resolve(!address.includes("/settings")),
    }),
  );
  assert.equal(checked.problems.length, 1);
  assert.match(
    checked.problems[0] ?? "",
    /“Settings, Appearance” does not open/,
  );
  assert.match(statesReport(checked), /not ready/);
});

test("two states that look the same are named together", async () => {
  // The dark address is not read by the prototype: it opens the light screen.
  const { photograph } = browser((address) =>
    address.replace("&state=dark", ""),
  );
  const checked = await checkStates(on({ photograph }));
  assert.equal(checked.problems.length, 1);
  assert.match(
    checked.problems[0] ?? "",
    /“First screen, dark” looks the same as “First screen, light”/,
  );
});

test("the first state that opens another way after the others is named", async () => {
  // What the second state leaves behind (a look saved on the account) changes
  // how the first opens from then on.
  let left = false;
  const photograph: Photograph = (address, file) => {
    if (address.includes("state=dark")) left = true;
    const look = left && address.endsWith("/start?as=draft") ? "dark" : "";
    writeFileSync(file, `${address}${look}`);
    return Promise.resolve();
  };
  // The first shot of the first state runs together with the others, so the
  // way it was left is what the third look sees.
  const checked = await checkStates(on({ photograph }));
  assert.equal(
    checked.problems.some((line) =>
      /“First screen, light” opened one way the first time/.test(line),
    ),
    true,
  );
});

test("a page that changes by itself is not blamed on the states", async () => {
  const { photograph } = browser((address, times) =>
    address.endsWith("/start?as=draft")
      ? `${address}${String(times)}`
      : address,
  );
  const checked = await checkStates(on({ photograph }));
  assert.deepEqual(checked.problems, []);
});

test("without a browser nothing is checked and nothing is refused", async () => {
  const photograph: Photograph = () => Promise.reject(new Error("no browser"));
  const checked = await checkStates(on({ photograph }));
  assert.deepEqual(checked.problems, []);
  assert.equal(checked.unchecked, "no browser");
  assert.match(
    statesReport(checked),
    /could not open the addresses in a browser/,
  );
});

test("each state is opened with the data it carries, the first again with its own", async () => {
  // What the demo shows: the picture follows the address and the data.
  let data = "busy-week";
  const brought: string[] = [];
  const photograph: Photograph = (address, file) => {
    writeFileSync(file, `${address} ${data}`);
    return Promise.resolve();
  };
  const checked = await checkStates(
    on({
      photograph,
      moments: [
        { name: "Orders page", opens: "/orders", data: "busy-week" },
        { name: "Nothing overdue", opens: "/orders?x=1", data: "empty" },
        { name: "Home", opens: "/" },
      ],
      bring: (now) => {
        brought.push(now);
        data = now;
        return Promise.resolve();
      },
    }),
  );
  assert.deepEqual(checked.problems, []);
  // The data was set for each group, and back to the first's for the repeat.
  assert.deepEqual(brought, ["busy-week", "empty", "busy-week"]);
  const [orders] = checked.pictures;
  assert.ok(orders);
  assert.equal(
    readFileSync(orders.file, "utf8"),
    "http://127.0.0.1:5173/orders busy-week",
  );
});
