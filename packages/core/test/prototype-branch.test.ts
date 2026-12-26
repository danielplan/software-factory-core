import assert from "node:assert/strict";
import { test } from "node:test";

import { PROTOTYPE_BRANCH } from "../src/kobble/prototype-fields.ts";

test("a prototype's branch may carry the number a taken name gets, so the board takes the free name it was given", () => {
  for (const name of [
    "proto/X-6-a",
    "proto/X-6-a-2",
    "proto/X-12-c-13",
    "proto/X-6-b2",
    "proto/X-6-b2-3",
  ])
    assert.match(name, PROTOTYPE_BRANCH);
  for (const name of [
    "proto/X-6-a-",
    "proto/X-6-A-2",
    "proto/X-6-a-b",
    "proto/X-6",
    "factory/issue-6",
  ])
    assert.doesNotMatch(name, PROTOTYPE_BRANCH);
});
