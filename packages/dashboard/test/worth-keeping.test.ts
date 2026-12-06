import assert from "node:assert/strict";
import { test } from "node:test";

import { worthKeeping } from "../src/features/support/worth-keeping.ts";

test("the resize observer's loop notice is not kept, a real error is", () => {
  assert.equal(
    worthKeeping(
      "ResizeObserver loop completed with undelivered notifications.",
    ),
    false,
  );
  assert.equal(worthKeeping("ResizeObserver loop limit exceeded"), false);
  assert.equal(
    worthKeeping("Cannot read properties of undefined (reading 'id')"),
    true,
  );
});
