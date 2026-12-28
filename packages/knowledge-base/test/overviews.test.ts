import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { checkDocs, writeOverviews } from "../src/index.ts";

// An index with the mark has its list written from the pages of its folder:
// the folders in it, then its pages, each with its heading and what it
// answers. The order stays, a new one goes last.

const page = (title: string, answers: string) =>
  `# ${title}\n\n**Type:** Reference · Answers: ${answers}\n\nWords.\n`;

const MARK =
  "<!-- Written from the pages by `npx software-factory check-docs --write`: the order is kept, a new page goes last. -->";

const HEAD = `# Features\n\n**Type:** Index · Answers: what is there?\n\nAbout them.\n`;
const index = (...items: string[]) => {
  const list = items.map((item) => item + "\n").join("");
  return `${HEAD}\n${MARK}\n\n${list}\nMore words.\n`;
};

function folder(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "overviews-"));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

const read = (root: string, file = "index.md") =>
  readFileSync(join(root, file), "utf8");

const items = (text: string) =>
  text.split("\n").filter((line) => line.startsWith("- "));

test("an overview is written from its pages: folders first, then pages, the words around it kept", () => {
  const root = folder({
    "index.md": index(),
    "b.md": page("Bee", "what is b?"),
    "a.md": page("A [way]", "what is a?"),
    "sub/index.md": `# Sub\n\n**Type:** Index · Answers: what is in sub?\n`,
  });
  assert.equal(writeOverviews(root), true);
  assert.equal(
    read(root),
    index(
      "- [Sub](sub/index.md): what is in sub?",
      "- [A \\[way\\]](a.md): what is a?",
      "- [Bee](b.md): what is b?",
    ),
  );
  assert.equal(writeOverviews(root), false);
});

test("the order stays, a new page goes last, a page that is gone leaves", () => {
  const root = folder({
    "index.md": index(
      "- [Zed](z.md): old words",
      "- [Gone](gone.md): gone",
      "- [Bee](b.md): what is b?",
    ),
    "z.md": page("Zed", "what is z?"),
    "b.md": page("Bee", "what is b?"),
    "a.md": page("Ay", "what is a?"),
  });
  writeOverviews(root);
  assert.deepEqual(items(read(root)), [
    "- [Zed](z.md): what is z?",
    "- [Bee](b.md): what is b?",
    "- [Ay](a.md): what is a?",
  ]);
});

test("a long line is wrapped, and an answer written over two lines is read whole", () => {
  const long = `${"why is it so ".repeat(30)}- and why + how?`;
  const root = folder({
    "index.md": index(),
    "a.md": "# Ay\n\n**Type:** Reference · Answers: what is\na, and why?\n",
    "b.md": page("Bee", long),
  });
  writeOverviews(root);
  const written = read(root);
  assert.ok(written.includes("- [Ay](a.md): what is a, and why?\n"));
  for (const line of written.split("\n").slice(7))
    assert.ok(line.length <= 100, line);
  // A continued line never starts like a new list item.
  assert.doesNotMatch(written, /\n {2}[-+*#] /);
  assert.equal(writeOverviews(root), false);
});

test("an index without the mark is not touched; a list of links elsewhere on the page is kept", () => {
  const plain = `${HEAD}\n- [Old](a.md): by hand\n`;
  const marked = `${HEAD}\n- [Elsewhere](../other.md)\n\n${MARK}\n`;
  const root = folder({
    "index.md": plain,
    "a.md": page("Ay", "what?"),
    "sub/index.md": marked,
    "sub/c.md": page("Sea", "what is c?"),
  });
  writeOverviews(root);
  assert.equal(read(root), plain);
  assert.equal(
    read(root, "sub/index.md"),
    `${marked}\n- [Sea](c.md): what is c?\n`,
  );
});

test("an out-of-date overview fails the check; flat docs pass as before", async () => {
  const files = {
    "docs/features/index.md": index(),
    "docs/features/a.md": page("Ay", "what is a?"),
  };
  const root = folder(files);
  const messages = async () =>
    (await checkDocs(root))
      .map(({ message }) => message)
      .filter((message) => message.includes("overview"));
  const named = { knowledgeBases: ["docs"] };
  const stale = await checkDocs(root, named);
  assert.ok(
    stale.some(
      ({ file, message }) =>
        file === "docs/features/index.md" &&
        message.includes("check-docs --write"),
    ),
  );
  writeOverviews(join(root, "docs"));
  const after = await checkDocs(root, named);
  assert.ok(!after.some(({ message }) => message.includes("overview")));
  assert.deepEqual(await messages(), []);
});
