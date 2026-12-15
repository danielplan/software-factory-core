import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { readCompany } from "../src/company/company.ts";

// A prototype's own situations (prototype.situations in factory.json): how
// a product with its own demo, and no world folder, offers them.

function read(prototype: unknown) {
  const file = join(mkdtempSync(join(tmpdir(), "company-")), "factory.json");
  writeFileSync(file, JSON.stringify({ name: "Shop", prototype }));
  return readCompany(file);
}

const START = { start: "npm start", reset: "npm start -- --reseed" };

test("a prototype names its situations by key and name, with a reset command to switch them", () => {
  const read1 = read({
    ...START,
    situations: [
      { key: "first-visit", name: "A first visit" },
      { key: "busy-week", name: "A busy week" },
    ],
  });
  assert.ok("company" in read1);
  assert.deepEqual(
    read1.company.prototype?.situations?.map((one) => one.key),
    ["first-visit", "busy-week"],
  );
  // None named: none, no switch.
  const none = read(START);
  assert.ok("company" in none);
  assert.equal(none.company.prototype?.situations, undefined);
});

test("situations without a reset command, a key twice, an empty list or a key a command cannot take are refused", () => {
  const one = { key: "first-visit", name: "A first visit" };
  const problem = (prototype: unknown) => {
    const found = read(prototype);
    assert.ok("problem" in found);
    return found.problem;
  };
  assert.match(
    problem({ start: "npm start", situations: [one] }),
    /needs prototype\.reset/,
  );
  assert.match(
    problem({ ...START, situations: [one, one] }),
    /names a key twice/,
  );
  assert.match(problem({ ...START, situations: [] }), /situations/);
  assert.match(
    problem({ ...START, situations: [{ key: "A first visit", name: "x" }] }),
    /situations/,
  );
});

// A setting this Kobble does not know is dropped by the schema; it is listed
// by its full name, so the team can be told (an older Kobble, a misspelling).
test("a setting the company file has and this Kobble does not know is listed by its full name", () => {
  const found = read({ ...START, situationz: [], deep: { more: 1 } });
  assert.ok("company" in found);
  assert.deepEqual(found.unknown, ["prototype.situationz", "prototype.deep"]);
  const top = join(mkdtempSync(join(tmpdir(), "company-")), "factory.json");
  writeFileSync(top, JSON.stringify({ name: "Shop", colour: "red" }));
  const read2 = readCompany(top);
  assert.ok("company" in read2);
  assert.deepEqual(read2.unknown, ["colour"]);
});

test("a company file with only known settings lists none", () => {
  const found = read(START);
  assert.ok("company" in found);
  assert.deepEqual(found.unknown, []);
});
