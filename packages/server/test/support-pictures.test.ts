import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { SupportPictures } from "../src/kobble/support-pictures.ts";

// A picture put in Sprocket's chat is kept on this computer, out of git,
// and Sprocket is told where it is.

const DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

test("a picture put in Sprocket's chat is kept, ignored by git, and named to Sprocket", () => {
  const factory = mkdtempSync(join(tmpdir(), "support-pictures-"));
  const pictures = new SupportPictures(factory);
  const [name] = pictures.save({ pictures: [DOT] });
  assert.ok(name);
  const file = pictures.file(name);
  assert.ok(file);
  assert.match(
    readFileSync(join(factory, ".gitignore"), "utf8"),
    /kobble\/support-pictures\//,
  );
  assert.ok(pictures.line([name]).includes(file));
  assert.equal(pictures.file("../factory.json"), null);
});

test("only pictures go in Sprocket's chat", () => {
  const pictures = new SupportPictures(
    mkdtempSync(join(tmpdir(), "support-pictures-")),
  );
  assert.throws(() =>
    pictures.save({ pictures: ["data:text/plain;base64,aGk="] }),
  );
  assert.throws(() => pictures.save({ pictures: Array(7).fill(DOT) }));
  assert.deepEqual(pictures.save({}), []);
});
