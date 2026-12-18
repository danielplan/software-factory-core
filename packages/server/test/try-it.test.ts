import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

import { GIT } from "@software-factory/knowledge-base";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { Refused } from "../src/refused.ts";
import {
  makeTryCopy,
  removeTryCopy,
  tryFolder,
} from "../src/extensions/factory/try-it/copy.ts";
import { notSeenIn } from "../src/extensions/factory/builder/not-seen.ts";
import { proofFor } from "../src/extensions/factory/builder/not-proven.ts";
import {
  markComment,
  proofMark,
} from "../src/extensions/factory/builder/protocol.ts";
import { handOffFor } from "../src/extensions/factory/try-it/hand-off.ts";
import {
  makeSituation,
  pageAt,
  tryParts,
} from "../src/extensions/factory/try-it/run.ts";
import { tryingIn } from "../src/extensions/factory/try-it/trying.ts";
import { stepFailed, stepsOf } from "../src/extensions/factory/try-it/steps.ts";
import { available } from "./copy-with-shop.ts";

// "Try it" on a card in Review (#686): the card's own branch, in a copy of
// its own, started the way the feature check starts it and kept until the
// owner decides or an hour passes.

const git = (cwd: string, ...args: string[]) =>
  execFileSync(GIT, args, { cwd, encoding: "utf8" }).trim();

// A project with a card's branch (factory/issue-9) one commit ahead of main.
function projectWithBranch() {
  const base = mkdtempSync(join(tmpdir(), "try-it-"));
  const project = join(base, "project");
  mkdirSync(project);
  git(project, "init", "-q", "-b", "main");
  git(project, "config", "user.email", "t@example.test");
  git(project, "config", "user.name", "T");
  writeFileSync(join(project, "page.txt"), "main\n");
  git(project, "add", ".");
  git(project, "commit", "-q", "-m", "main");
  git(project, "checkout", "-q", "-b", "factory/issue-9");
  writeFileSync(join(project, "page.txt"), "the card's version\n");
  git(project, "commit", "-q", "-am", "card");
  git(project, "checkout", "-q", "main");
  return { project, base };
}

const room = () => Number.POSITIVE_INFINITY;
const tools = () => ({
  available,
  step: () => {},
  onActivity: () => {},
  free: room,
});

test("the copy is the card's branch in a copy of its own, and the owner's folder and branch stay as they were", async () => {
  const { project } = projectWithBranch();
  const copy = await makeTryCopy(project, 9, tools());
  assert.equal(copy.folder, tryFolder(project, 9));
  assert.equal(
    readFileSync(join(copy.folder, "page.txt"), "utf8"),
    "the card's version\n",
  );
  assert.equal(copy.commit, git(project, "rev-parse", "factory/issue-9"));
  assert.equal(git(copy.folder, "rev-parse", "HEAD"), copy.commit);
  // The owner's own folder: still on main, with main's file.
  assert.equal(git(project, "rev-parse", "--abbrev-ref", "HEAD"), "main");
  assert.equal(readFileSync(join(project, "page.txt"), "utf8"), "main\n");
  assert.equal(git(project, "status", "--porcelain"), "");

  // A change on the branch: the same copy is brought to it, not left behind.
  git(project, "checkout", "-q", "factory/issue-9");
  writeFileSync(join(project, "page.txt"), "changed\n");
  git(project, "commit", "-q", "-am", "visible change");
  git(project, "checkout", "-q", "main");
  const again = await makeTryCopy(project, 9, tools());
  assert.notEqual(again.commit, copy.commit);
  assert.equal(
    readFileSync(join(again.folder, "page.txt"), "utf8"),
    "changed\n",
  );
});

test("the copy makes its own settings files from the project's examples, never the owner's", async () => {
  const { project } = projectWithBranch();
  git(project, "checkout", "-q", "factory/issue-9");
  writeFileSync(join(project, ".gitignore"), ".env\n");
  writeFileSync(join(project, ".env.example"), "PORT=3000\n");
  git(project, "add", ".gitignore", ".env.example");
  git(project, "commit", "-q", "-m", "settings example");
  git(project, "checkout", "-q", "main");
  writeFileSync(join(project, ".env"), "PORT=the-owners\n");
  const copy = await makeTryCopy(project, 9, tools());
  assert.equal(
    readFileSync(join(copy.folder, ".env"), "utf8"),
    "PORT=3000\n",
  );
});

test("the copy goes with what its products made beside it, and nothing else", async () => {
  const { project } = projectWithBranch();
  const copy = await makeTryCopy(project, 9, tools());
  const data = `${copy.folder}-data`;
  const other = tryFolder(project, 90);
  mkdirSync(data);
  mkdirSync(other);
  await removeTryCopy(project, 9);
  assert.equal(existsSync(copy.folder), false);
  assert.equal(existsSync(data), false);
  assert.equal(existsSync(other), true);
  // Nothing there to take away is no problem.
  await removeTryCopy(project, 9);
});

test("a card whose branch is not there, or a disk with no room, is said in words and nothing is made", async () => {
  const { project } = projectWithBranch();
  await assert.rejects(
    makeTryCopy(project, 10, tools()),
    (error: unknown) =>
      error instanceof Refused && /not pushed yet/.test(error.message),
  );
  assert.equal(existsSync(tryFolder(project, 10)), false);
  await assert.rejects(
    makeTryCopy(project, 9, { ...tools(), free: () => 1000 }),
    (error: unknown) =>
      error instanceof Refused && /not enough room/.test(error.message),
  );
});

function runFile(text: string): string {
  const copy = mkdtempSync(join(tmpdir(), "try-it-run-"));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  writeFileSync(join(runs, "issue-7-x.md"), text);
  return copy;
}

test("the check's hand-off: the page to open and the situation to make; a path only", () => {
  const written = runFile(
    '## Result\n\n### Try it\n\n- **Open:** /explore/X-2\n- **Set up:** an exploration with the idea\n  "Add a dark mode".\n\n### Later\n\n- x\n',
  );
  assert.deepEqual(handOffFor(written, 7), {
    open: "/explore/X-2",
    setUp: 'an exploration with the idea "Add a dark mode".',
  });
  // An address of another site is no page of the product.
  const other = runFile("### Try it\n\n- **Open:** https://example.test/x\n");
  assert.equal(handOffFor(other, 7).open, "");
  assert.equal(handOffFor(runFile("### Later\n\n- x\n"), 7).setUp, "");
  assert.equal(
    handOffFor(runFile("### Try it\n\n- **Open:** //evil.test\n"), 7).open,
    "",
  );
});

test("a page opens on the copy's own address, at the path asked", () => {
  assert.equal(
    pageAt("http://127.0.0.1:20099/", "/explore/X-2"),
    "http://127.0.0.1:20099/explore/X-2",
  );
  assert.equal(
    pageAt("http://127.0.0.1:20099/", ""),
    "http://127.0.0.1:20099/",
  );
});

test("steps are what the check could not see: what to do, what should be seen; a step that fails says both", () => {
  const steps = stepsOf([
    {
      what: "Doodle's first answer",
      why: "x",
      tryIt: "Send the idea.",
      see: "A question back.",
    },
    { what: "The long idea", why: "y", tryIt: "" },
  ]);
  assert.deepEqual(steps, [
    {
      id: 0,
      what: "Doodle's first answer",
      doIt: "Send the idea.",
      see: "A question back.",
    },
    { id: 1, what: "The long idea", doIt: "The long idea", see: "" },
  ]);
  const failed = stepFailed(steps[0]!, " It said nothing. ");
  assert.match(failed, /Doodle's first answer/);
  assert.match(failed, /Send the idea\./);
  assert.match(failed, /A question back\./);
  assert.match(failed, /It said nothing\.$/);
});

const REPO = join(import.meta.dirname, "..", "..", "..");

test("the copy's products are told whose version runs, run in a home folder of their own, with the stand-ins on", () => {
  const parts = tryParts(REPO, available, 686, "0123456789abcdef");
  const server = parts.find((part) => part.id === "server");
  assert.equal(server?.env?.FACTORY_TRY_CARD, "686");
  assert.equal(server.env.FACTORY_TRY_COMMIT, "0123456");
  assert.equal(server.env.SOFTWARE_FACTORY_HOME, `${REPO}-home`);
  assert.equal(server.env.KOBBLE_STAND_IN_BOARD, "1");
  const page = parts.find((part) => part.id === "dashboard");
  assert.equal(page?.env?.FACTORY_TRY_CARD, "686");
});

test("the situation is made by the product's own command, told what the check described, and may name the page", async () => {
  const copy = mkdtempSync(join(tmpdir(), "try-it-situation-"));
  mkdirSync(join(copy, "factory", "runs"), { recursive: true });
  mkdirSync(join(copy, "shop"), { recursive: true });
  writeFileSync(
    join(copy, "factory", "factory.json"),
    JSON.stringify({
      name: "Beta",
      kits: ["react-web-app"],
      products: ["shop"],
    }),
  );
  const seen = join(copy, "seen.json");
  writeFileSync(
    join(copy, "shop", "make.mjs"),
    `import { writeFileSync } from "node:fs";
writeFileSync(process.argv[2], JSON.stringify(process.env));
console.log("FACTORY_OPEN=/explore/X-9");`,
  );
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
      tryIt: {
        about: "Say the idea in quotes.",
        situation: `node make.mjs ${seen}`,
      },
    }),
  );
  writeFileSync(
    join(copy, "factory", "runs", "issue-7-x.md"),
    '### Try it\n\n- **Open:** /explore\n- **Set up:** an exploration with the idea "Dark mode"\n',
  );
  const made = await makeSituation({
    copy,
    available,
    number: 7,
    commit: "abc",
    started: [
      { id: "shop-app", address: "http://127.0.0.1:20099/", screen: true },
    ],
  });
  assert.deepEqual(made, { open: "/explore/X-9", problem: null });
  const env = JSON.parse(readFileSync(seen, "utf8")) as Record<string, string>;
  assert.equal(
    env.FACTORY_TRY_SETUP,
    'an exploration with the idea "Dark mode"',
  );
  assert.equal(env.FACTORY_TRY_CARD, "7");
  assert.equal(env.FACTORY_URL_SHOP_APP, "http://127.0.0.1:20099/");

  // A command that fails does not stop the copy: it opens where the check said, and says so.
  writeFileSync(
    join(copy, "shop", "make.mjs"),
    'console.error("the board is closed"); process.exit(1);',
  );
  const failed = await makeSituation({
    copy,
    available,
    number: 7,
    commit: "abc",
    started: [],
  });
  assert.equal(failed.open, "/explore");
  assert.match(failed.problem ?? "", /the board is closed/);
  // Nothing described, nothing to make.
  const none = await makeSituation({
    copy: runFile("### Later\n"),
    available,
    number: 7,
    commit: "abc",
    started: [],
  });
  assert.deepEqual(none, { open: "", problem: null });
});

test("a Kobble started for a card's Try it knows whose version it is; the owner's own does not", () => {
  assert.deepEqual(
    tryingIn({ FACTORY_TRY_CARD: "686", FACTORY_TRY_COMMIT: "0123456789" }),
    { card: 686, commit: "0123456" },
  );
  assert.equal(tryingIn({}), null);
  assert.equal(tryingIn({ FACTORY_TRY_CARD: "x" }), null);
  assert.equal(tryingIn({ FACTORY_TRY_CARD: "0" }), null);
});

test("what a person should see is read from the Proof and kept on the note, so it reaches the card's steps", () => {
  const copy = runFile(
    "## Result\n\n### Proof\n\n1. **Promise:** Doodle asks back.\n   - **Verdict:** Not proven: taste.\n   - **Look at:** Doodle's first answer\n   - **Try it:** Send the idea.\n   - **Should see:** A question back.\n",
  );
  const proof = proofFor(copy, 7);
  assert.ok(proof);
  assert.equal(proof.promises[0]?.see, "A question back.");
  const note = markComment(`Built.\n\n${proofMark(proof)}`, "review-ready");
  const seen = notSeenIn([{ body: note }]);
  assert.equal(seen.items[0]?.see, "A question back.");
  assert.deepEqual(stepsOf(seen.items), [
    {
      id: 0,
      what: "Doodle's first answer",
      doIt: "Send the idea.",
      see: "A question back.",
    },
  ]);
});
