import assert from "node:assert/strict";
import { test } from "node:test";

import { inProject } from "../src/api/project.ts";

// Kobble serves several projects from one address: what the page asks of
// the factory names the project it is open on.

test("an answer from the factory names the project open", () => {
  assert.equal(inProject("/api/state", "shop"), "/api/state?project=shop");
  assert.equal(
    inProject("/api/kobble/exploration?id=X-1", "shop"),
    "/api/kobble/exploration?id=X-1&project=shop",
  );
  assert.equal(
    inProject("/theme.css", "my shop"),
    "/theme.css?project=my%20shop",
  );
});

test("what the hub answers itself, a page, and no project at all stay as they are", () => {
  assert.equal(inProject("/api/projects", "shop"), "/api/projects");
  assert.equal(
    inProject("/api/projects/folders?path=%2Fhome", "shop"),
    "/api/projects/folders?path=%2Fhome",
  );
  assert.equal(inProject("/explore/X-1", "shop"), "/explore/X-1");
  assert.equal(inProject("/api/state", null), "/api/state");
  // A project whose id merely starts like the hub's route is still named.
  assert.equal(
    inProject("/api/projectsx", "shop"),
    "/api/projectsx?project=shop",
  );
});
