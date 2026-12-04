import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { withVariantPhones } from "../src/extensions/explorations/variant-phones.ts";
import type { VersionRun } from "../src/prototypes/mode.ts";

// Each variant's box on the board opens that variant on a phone: the
// phone's address with the variant in it, as its own QR code.

const board = (variants: { key: string }[]) =>
  ({
    things: [
      {
        kind: "prototype",
        key: "A",
        variants: variants.map((one) => ({ ...one, name: "", difference: "" })),
      },
    ],
    links: [],
  }) as unknown as Board;

const run = (phone: string | null) =>
  ({
    version: "A",
    phone: phone ? { url: phone, qr: { size: 0, cells: [] } } : null,
  }) as unknown as VersionRun;

test("each variant gets its own phone address and QR code", () => {
  const [made] = withVariantPhones(
    [run("https://192.168.1.4:5000/shop?x=1")],
    board([{ key: "A" }, { key: "B" }]),
  );
  assert.deepEqual(Object.keys(made?.phones ?? {}), ["A", "B"]);
  assert.equal(
    made?.phones?.["B"]?.url,
    "https://192.168.1.4:5000/shop?x=1&variant=B",
  );
  assert.ok(made.phones["B"].qr);
});

test("one variant, no phone, or an address it cannot read: as it was", () => {
  const one = run("https://192.168.1.4:5000/");
  assert.equal(withVariantPhones([one], board([{ key: "A" }]))[0], one);
  const none = run(null);
  assert.equal(
    withVariantPhones([none], board([{ key: "A" }, { key: "B" }]))[0],
    none,
  );
  const odd = withVariantPhones(
    [run("not an address")],
    board([{ key: "A" }, { key: "B" }]),
  )[0];
  assert.equal(odd?.phones?.["A"]?.url, "not an address");
});
