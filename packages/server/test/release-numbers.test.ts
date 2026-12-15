import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aheadOf,
  bumpOf,
  checkNumber,
  codeVersion,
  FIRST_NUMBER,
  lastNumber,
  nextNumber,
  numberOfTag,
  suggestedNumber,
  unraisedVersion,
  versionIn,
  whyFits,
} from "../src/extensions/releases/numbers.ts";
import {
  bodyOf,
  listedNotes,
  type Merged,
} from "../src/extensions/releases/notes.ts";

test("with nothing to act on the last number goes up, new things included", () => {
  assert.equal(nextNumber("1.4.2", false), "1.4.3");
});

test("with something to act on the middle number goes up and the last starts again", () => {
  assert.equal(nextNumber("1.4.3", true), "1.5.0");
});

test("the first release gets the starting number, whatever the kobold says", () => {
  assert.equal(nextNumber(null, false), FIRST_NUMBER);
  assert.equal(nextNumber(null, true), FIRST_NUMBER);
});

test("the highest vX.Y.Z tag is the last; other tags are ignored", () => {
  assert.equal(
    lastNumber(["v1.4.2", "v1.10.0", "v1.9.9", "release-2.0.0", "v2", "v1.4"]),
    "1.10.0",
  );
  assert.equal(lastNumber(["release-1.0.0"]), null);
  assert.equal(lastNumber([]), null);
  assert.equal(numberOfTag("v0.1.0"), "0.1.0");
  assert.equal(numberOfTag("v0.1.0-rc1"), null);
});

test("a number the team types must be x.y.z, higher than the last, and new", () => {
  assert.equal(checkNumber(" 1.5.0 ", "1.4.3", ["v1.4.3"]), "1.5.0");
  assert.equal(checkNumber("0.0.1", null, []), "0.0.1");
  assert.throws(() => checkNumber("1.5", "1.4.3", []), /not a release number/);
  assert.throws(() => checkNumber("v1.5.0", "1.4.3", []), /not a release/);
  assert.throws(() => checkNumber("1.4.3", "1.4.3", []), /not higher/);
  assert.throws(() => checkNumber("1.3.9", "1.4.3", []), /not higher/);
  assert.throws(
    () => checkNumber("1.4.4", "1.4.3", ["v1.4.4"]),
    /release 1.4.4 already/,
  );
});

const merged = (
  number: number,
  title: string,
  type: Merged["type"],
): Merged => ({
  number,
  title,
  type,
  body: "",
  url: `https://github.com/acme/shop/pull/${String(number)}`,
});

test("without the kobold's draft, each pull request is a change of its card's type, not of its title", () => {
  const all = [
    merged(1, "Fix the header", "feature"),
    merged(3, "Crash on empty cart", "bug"),
    merged(4, "Faster search", "improvement"),
    merged(5, "Tidy the readme", null),
  ];
  assert.equal(
    bodyOf(listedNotes(all), all),
    [
      "- New: **Fix the header**",
      "- Fixed: **Crash on empty cart**",
      "- Changed: **Faster search**",
      "- Changed: **Tidy the readme**",
      "",
      "Pull requests: [#1](https://github.com/acme/shop/pull/1), [#3](https://github.com/acme/shop/pull/3), [#4](https://github.com/acme/shop/pull/4), [#5](https://github.com/acme/shop/pull/5)",
      "",
    ].join("\n"),
  );
  assert.equal(bodyOf({ en: [] }, []), "\n");
});

test("how a number goes up from the last", () => {
  assert.equal(bumpOf("0.1.0", null), "first");
  assert.equal(bumpOf("1.4.3", "1.4.2"), "patch");
  assert.equal(bumpOf("1.5.0", "1.4.2"), "minor");
  assert.equal(bumpOf("2.0.0", "1.4.2"), "major");
  assert.equal(bumpOf("1.4.2", "1.4.2"), null);
  assert.equal(bumpOf("1.3.9", "1.4.2"), null);
  assert.equal(bumpOf("one", "1.4.2"), null);
});

test("the code's version is the number when it is ahead of the last release", () => {
  assert.equal(suggestedNumber("0.15.5", true, "0.15.6"), "0.15.6");
  assert.equal(suggestedNumber("0.15.5", false, "0.16.0"), "0.16.0");
  assert.equal(suggestedNumber("0.15.6", true, "0.15.6"), "0.16.0");
  assert.equal(suggestedNumber("0.15.6", false, null), "0.15.7");
  assert.equal(aheadOf("1.0.0", null), "1.0.0");
  assert.equal(aheadOf("1.4.2", "1.4.3"), null);
});

test("the kobold's reason fits only a number that goes up its way", () => {
  assert.equal(whyFits(false, "patch"), true);
  assert.equal(whyFits(false, "minor"), false);
  assert.equal(whyFits(true, "minor"), true);
  assert.equal(whyFits(true, "major"), true);
  assert.equal(whyFits(true, "patch"), false);
  assert.equal(whyFits(true, "first"), true);
  assert.equal(whyFits(false, null), false);
});

test("the version the code says, from package.json or the core's CORE_VERSION", () => {
  assert.equal(versionIn("package.json", '{"version": "1.2.3"}'), "1.2.3");
  assert.equal(versionIn("package.json", '{"version": "0.0.0"}'), null);
  assert.equal(versionIn("package.json", '{"private": true}'), null);
  assert.equal(versionIn("package.json", "not json"), null);
  assert.equal(
    versionIn(
      "packages/core/src/version.ts",
      'export const CORE_VERSION = "0.15.6";',
    ),
    "0.15.6",
  );
  assert.equal(versionIn("packages/core/src/version.ts", "nothing"), null);
});

test("a number other than the code's version ahead of the last is refused", () => {
  assert.equal(checkNumber("0.15.6", "0.15.5", [], "0.15.6"), "0.15.6");
  assert.throws(
    () => checkNumber("0.16.0", "0.15.5", [], "0.15.6"),
    /The code says the next version is 0\.15\.6/,
  );
  assert.equal(checkNumber("0.15.7", "0.15.6", [], "0.15.6"), "0.15.7");
});

test("the code's release version: CORE_VERSION when ahead; package.json's only as the very next patch or minor", () => {
  const core = (version: string) => ({ core: version, packageJson: "9.9.9" });
  const pkg = (version: string) => ({ core: null, packageJson: version });
  assert.equal(codeVersion(core("0.16.0"), "0.15.5", ["v0.15.5"]), "0.16.0");
  assert.equal(codeVersion(core("1.0.0"), null, []), "1.0.0");
  assert.equal(codeVersion(core("0.15.5"), "0.15.5", ["v0.15.5"]), null);
  const tags = ["v0.3.1", "v0.3.2"];
  assert.equal(codeVersion(pkg("0.3.3"), "0.3.2", tags), "0.3.3");
  assert.equal(codeVersion(pkg("0.4.0"), "0.3.2", tags), "0.4.0");
  // npm's (or a starter's) default, a skipped number, an old one, or none
  // before the first release: the tags decide.
  assert.equal(codeVersion(pkg("1.0.0"), "0.3.2", tags), null);
  assert.equal(codeVersion(pkg("0.3.5"), "0.3.2", tags), null);
  assert.equal(codeVersion(pkg("0.5.0"), "0.3.2", tags), null);
  assert.equal(codeVersion(pkg("0.3.1"), "0.3.2", tags), null);
  assert.equal(codeVersion(pkg("0.1.0"), null, []), null);
  assert.equal(codeVersion(pkg("0.3.3"), "0.3.2", [...tags, "v0.3.3"]), null);
  assert.equal(
    codeVersion({ core: null, packageJson: null }, "0.3.2", tags),
    null,
  );
});

test("the code keeps an unraised version when CORE_VERSION is there and not ahead of the last release", () => {
  const core = (version: string | null) => ({
    core: version,
    packageJson: "9.9.9",
  });
  // Equal to the last release: it says nothing as the number, yet the code
  // keeps one, so a release has to raise it first.
  assert.equal(codeVersion(core("0.15.37"), "0.15.37", ["v0.15.37"]), null);
  assert.equal(unraisedVersion(core("0.15.37"), "0.15.37"), "0.15.37");
  assert.equal(unraisedVersion(core("0.15.30"), "0.15.37"), "0.15.30");
  // Ahead: it is the number, nothing to raise.
  assert.equal(unraisedVersion(core("0.15.38"), "0.15.37"), null);
  // The first release takes what the code says; no CORE_VERSION: not kept.
  assert.equal(unraisedVersion(core("0.1.0"), null), null);
  assert.equal(unraisedVersion(core(null), "0.15.37"), null);
});
