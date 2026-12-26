import assert from "node:assert/strict";
import { test } from "node:test";

import { usageSettings } from "@software-factory/core";
import type { TFunction } from "i18next";

import { settingWords } from "../src/i18n/server-texts.ts";

// The usage log's setting is said in the reader's language: core's words are
// still the ones matched.

const t = ((key: string) => key) as unknown as TFunction;

test("the usage log's words are said again, other settings stay", () => {
  assert.equal(settingWords(usageSettings.about, t), "settings.usage.about");
  assert.equal(
    settingWords(usageSettings.fields[0]?.help ?? "", t),
    "settings.usage.help",
  );
  assert.equal(settingWords("Another setting.", t), "Another setting.");
});
