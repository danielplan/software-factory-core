import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  adoptGeneralSettings,
  builderModel,
  chooseLanguage,
  generalRoot,
  groupView,
  languageChoice,
  makerModel,
  readGroup,
  saveGroup,
  type SettingGroup,
} from "../src/index.ts";
import { modelSettings, MAKER_MODEL_KEY } from "../src/agents/model-setting.ts";
import { languageSettings } from "../src/agents/language-settings.ts";

// Each test has a home of its own, so one never sees another's choices.
function freshHome() {
  process.env.SOFTWARE_FACTORY_HOME = mkdtempSync(
    join(tmpdir(), "general-home-"),
  );
}

function project(personal = "") {
  const root = mkdtempSync(join(tmpdir(), "general-"));
  mkdirSync(join(root, "settings"));
  writeFileSync(join(root, "settings", "factory.env"), personal);
  return root;
}

test("a general group is read from and saved in Kobble's home, the same for every project", () => {
  freshHome();
  const one = project();
  const two = project();
  saveGroup(modelSettings, one, { [MAKER_MODEL_KEY]: "opus" });
  assert.equal(makerModel(one), "opus");
  assert.equal(makerModel(two), "opus");
  assert.match(
    readFileSync(join(generalRoot(), "settings", "factory.env"), "utf8"),
    /FACTORY_MAKER_MODEL=opus/,
  );
  // Nothing was written in the project.
  assert.equal(readFileSync(join(one, "settings", "factory.env"), "utf8"), "");
});

test("the language is general too", () => {
  freshHome();
  const one = project();
  const two = project();
  chooseLanguage(one, "de");
  assert.equal(languageChoice(two), "de");
  chooseLanguage(one, "browser");
  assert.equal(languageChoice(two), "browser");
});

test("a project's own old choice does not override the general one", () => {
  freshHome();
  const old = project("FACTORY_MAKER_MODEL=haiku\n");
  assert.equal(makerModel(old), "sonnet");
  assert.equal(readGroup(modelSettings, old)[MAKER_MODEL_KEY], undefined);
  assert.equal(
    groupView(modelSettings, old).fields.find(
      (field) => field.key === MAKER_MODEL_KEY,
    )?.value,
    null,
  );
});

test("the first project's old choices become the general ones, once", () => {
  freshHome();
  const first = project(
    "FACTORY_MAKER_MODEL=haiku\nFACTORY_LANGUAGE=it\nFACTORY_OTHER=keep\n",
  );
  const second = project("FACTORY_MAKER_MODEL=opus\nFACTORY_LANGUAGE=de\n");
  const groups: SettingGroup[] = [modelSettings, languageSettings];
  const adopted = adoptGeneralSettings(groups, first);
  assert.deepEqual(
    adopted.toSorted((a, b) => a.localeCompare(b)),
    ["FACTORY_LANGUAGE", "FACTORY_MAKER_MODEL"],
  );
  assert.equal(makerModel(second), "haiku");
  assert.equal(languageChoice(second), "it");
  // A project that comes later does not change what is general.
  assert.deepEqual(adoptGeneralSettings(groups, second), []);
  assert.equal(makerModel(second), "haiku");
  // What is not general stays where it was.
  assert.match(
    readFileSync(join(first, "settings", "factory.env"), "utf8"),
    /FACTORY_OTHER=keep/,
  );
});

test("the builder's team model is adopted before its former personal fallback", () => {
  freshHome();
  const first = project("FACTORY_BUILDER_MODEL=opus\n");
  writeFileSync(join(first, "team.env"), "FACTORY_BUILDER_MODEL=haiku\n");
  assert.deepEqual(adoptGeneralSettings([modelSettings], first), [
    "FACTORY_BUILDER_MODEL",
  ]);
  assert.equal(builderModel(first), "haiku");
  assert.match(
    readFileSync(join(generalRoot(), "settings", "factory.env"), "utf8"),
    /FACTORY_BUILDER_MODEL=haiku/,
  );
  assert.equal(readFileSync(join(first, "team.env"), "utf8"), "");
});
