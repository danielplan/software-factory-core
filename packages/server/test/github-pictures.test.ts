import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { carryPictures } from "../src/extensions/github/carry-pictures.ts";
import { readGitHubPictures } from "../src/extensions/github/read-pictures.ts";
import type { Cli, Ran } from "../src/github-cli.ts";

// A card's pictures go to GitHub with it: attached, else on the shared
// pictures branch, else the card says which is missing.

const REPO = "acme/shop";
const ONE = "factory/kobble/explorations/X-1/pictures/one.png";
const TWO = "factory/kobble/explorations/X-1/pictures/two.png";
const TEXT = `Plan\n\n![One](${ONE})\n\n![Two](${TWO})`;
const URL = "https://github.com/user-attachments/assets/";

const git = async (cwd: string, ...args: string[]) =>
  (await run("git", ["-C", cwd, ...args])).trim();

// A project with two pictures, whose origin (when it has one) is a bare
// repository on this computer standing in for GitHub.
async function project({ origin = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), "carry-"));
  const bare = join(root, "origin.git");
  const folder = join(root, "project");
  await run("git", ["init", "--quiet", "--bare", bare]);
  await run("git", ["init", "--quiet", folder]);
  await git(folder, "config", "user.name", "Test");
  await git(folder, "config", "user.email", "test@example.test");
  if (origin) {
    const address = `https://github.com/${REPO}.git`;
    await git(folder, "remote", "add", "origin", address);
    await git(folder, "config", `url.${bare}.insteadOf`, address);
  }
  mkdirSync(join(folder, dirname(ONE)), { recursive: true });
  writeFileSync(join(folder, ONE), "one");
  writeFileSync(join(folder, TWO), "two");
  return { folder, bare };
}

// The issue's text as the pretend GitHub keeps it; `attaches` says which
// files gh can upload.
function issue(folder: string, attaches: (file: string) => boolean) {
  const kept = { body: TEXT, attached: [] as string[] };
  const write = async (body: string, files: string[]) => {
    const good = files.filter(attaches);
    if (files.length > 0 && good.length === 0)
      throw new Error("unknown flag: --attach");
    kept.attached.push(...good);
    kept.body = good.reduce(
      (text, file) =>
        text.replace(`(${file})`, `(${URL}${String(file.length)})`),
      body,
    );
    if (good.length < files.length) throw new Error("some uploads failed");
  };
  const on = {
    repository: REPO,
    project: folder,
    write,
    read: async () => kept.body,
  };
  return { kept, on };
}

test("pictures that attach replace their paths, and nothing else is done", async () => {
  const { folder, bare } = await project();
  const { kept, on } = issue(folder, () => true);
  await carryPictures(TEXT, on);
  assert.deepEqual(kept.attached, [ONE, TWO]);
  assert.doesNotMatch(kept.body, /factory\/kobble/);
  assert.equal(await git(bare, "branch", "--list"), "");
});

test("a picture that cannot be attached goes to the shared branch, which the card links to", async () => {
  const { folder, bare } = await project();
  const { kept, on } = issue(folder, (file) => file === ONE);
  await carryPictures(TEXT, on);
  const commit = await git(bare, "rev-parse", "factory/pictures");
  assert.ok(
    kept.body.includes(
      `![Two](https://github.com/${REPO}/blob/${commit}/${TWO}?raw=true)`,
    ),
  );
  assert.ok(kept.body.includes(`![One](${URL}`));
  assert.equal(await git(bare, "show", `${commit}:${TWO}`), "two");

  // A later card adds to the same branch, keeping the earlier pictures.
  const later = issue(folder, () => false);
  later.kept.body = `![One](${ONE})`;
  await carryPictures(later.kept.body, later.on);
  assert.equal(await git(bare, "show", `factory/pictures:${TWO}`), "two");
  assert.equal(await git(bare, "show", `factory/pictures:${ONE}`), "one");
  // The project's own files and index are untouched.
  assert.match(await git(folder, "status", "--porcelain"), /^\?\? factory\/$/);

  // An agent reads it back from the branch, byte for byte.
  const cli = { run: async () => ({ code: 1, out: "", err: "" }) };
  const [bytes] = await readGitHubPictures(
    { cli, repository: REPO, project: folder },
    7,
    [`https://github.com/${REPO}/blob/${commit}/${TWO}?raw=true`],
  );
  assert.equal(bytes?.toString(), "two");
});

test("when neither works the card says which drawing is missing", async () => {
  const { folder } = await project({ origin: false });
  const { kept, on } = issue(folder, () => false);
  await carryPictures(TEXT, on);
  assert.ok(kept.body.startsWith("Plan"));
  assert.match(kept.body, /\*\*Missing drawing:\*\* “One”/);
  assert.match(kept.body, /\*\*Missing drawing:\*\* “Two”/);
  assert.doesNotMatch(kept.body, /!\[/);
});

test("a picture that is not in the project is said missing; text without pictures is left alone", async () => {
  const { folder } = await project();
  const { kept, on } = issue(folder, () => true);
  kept.body = "![Gone](factory/kobble/gone.png)";
  await carryPictures(kept.body, on);
  assert.match(kept.body, /Missing drawing:\*\* “Gone”/);
  kept.body = "No pictures";
  await carryPictures(kept.body, on);
  assert.equal(kept.body, "No pictures");
});

test("an attachment in a private repository is downloaded from the signed address GitHub gives", async () => {
  const signed =
    "https://private-user-images.githubusercontent.com/1/2-abc-123.png?jwt=x&amp;y=1";
  const asked: string[][] = [];
  const cli: Pick<Cli, "run"> = {
    run: async (args): Promise<Ran> => {
      asked.push(args);
      const html = args[1]?.endsWith("/comments")
        ? JSON.stringify([{ body_html: "" }])
        : JSON.stringify({
            body_html: `<a href="${signed}"><img src="${signed}"></a>`,
          });
      return { code: 0, out: html, err: "" };
    },
  };
  const got: string[] = [];
  const [bytes] = await readGitHubPictures(
    {
      cli,
      repository: REPO,
      project: ".",
      download: async (url) => {
        got.push(url);
        return Buffer.from("image");
      },
    },
    7,
    [`${URL}abc-123`],
  );
  assert.equal(bytes?.toString(), "image");
  assert.deepEqual(got, [signed.replace("&amp;", "&")]);
  assert.ok(asked[0]?.includes("Accept: application/vnd.github.full+json"));
});
