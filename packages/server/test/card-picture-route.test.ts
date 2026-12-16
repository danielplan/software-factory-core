import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { FileAnswer } from "../src/http.ts";
import { pictureOfFactory } from "../src/extensions/factory/card-picture.ts";
import { Refused } from "../src/refused.ts";

// A picture in a card's text (an agreed drawing, kept in an exploration's
// pictures/ folder) is shown on the card's page: the factory gives the
// pictures under its own folder, and nothing outside it.

function aProject() {
  const project = mkdtempSync(join(tmpdir(), "card-picture-"));
  const pictures = join(project, "factory/kobble/explorations/X-6/pictures");
  mkdirSync(pictures, { recursive: true });
  writeFileSync(join(pictures, "drawing-1-abcd1234.png"), "PNG");
  writeFileSync(join(pictures, "notes.txt"), "not a picture");
  mkdirSync(join(project, "app"));
  writeFileSync(join(project, "app", "logo.png"), "PNG");
  writeFileSync(join(project, "secret.png"), "PNG");
  return project;
}

test("a picture under the factory's folder is given, with its type", () => {
  const project = aProject();
  const answer = pictureOfFactory(
    project,
    "factory/kobble/explorations/X-6/pictures/drawing-1-abcd1234.png",
  );
  assert.ok(answer instanceof FileAnswer);
  assert.equal(answer.type, "image/png");
  assert.ok(answer.file.endsWith("drawing-1-abcd1234.png"));
});

test("nothing outside the factory's folder is given, however the path is written", () => {
  const project = aProject();
  for (const path of [
    "app/logo.png",
    "secret.png",
    "factory/../secret.png",
    "factory/../../etc/passwd.png",
    `${project}/secret.png`,
    "/etc/hosts.png",
  ])
    assert.throws(() => pictureOfFactory(project, path), Refused, path);
});

test("a file that is not a picture, or is not there, is refused", () => {
  const project = aProject();
  for (const path of [
    "factory/kobble/explorations/X-6/pictures/notes.txt",
    "factory/kobble/explorations/X-6/pictures/gone.png",
    "factory/kobble/explorations/X-6/pictures",
  ])
    assert.throws(() => pictureOfFactory(project, path), Refused, path);
});

test("a link inside the factory's folder to a file outside it is not followed", () => {
  const project = aProject();
  symlinkSync(
    join(project, "secret.png"),
    join(project, "factory", "sneaky.png"),
  );
  assert.throws(() => pictureOfFactory(project, "factory/sneaky.png"), Refused);
});

test("a picture whose name begins with two dots is still inside the folder", () => {
  const project = aProject();
  writeFileSync(join(project, "factory", "..shot.png"), "PNG");
  assert.ok(
    pictureOfFactory(project, "factory/..shot.png") instanceof FileAnswer,
  );
});
