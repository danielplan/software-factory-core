import assert from "node:assert/strict";
import { test } from "node:test";

import { isClosed } from "../src/extensions/explorations/board/closed.ts";

test("a sent or dropped exploration's board is read only, the others are not", () => {
  assert.equal(isClosed("handed-off"), true);
  assert.equal(isClosed("dropped"), true);
  assert.equal(isClosed("exploring"), false);
  assert.equal(isClosed("waiting"), false);
});
