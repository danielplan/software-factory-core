import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { checkDocs } from "../src/index.ts";

// The hint for a paragraph over 70 words, on a small made-up knowledge base.

const words = (count: number) => Array(count).fill("word").join(" ");

async function hints(body: string, name = "features/facts.md") {
  const root = mkdtempSync(join(tmpdir(), "docs-"));
  const files = {
    "context/index.md": `# K\n\n**Type:** Index · Answers: where?\n\n[A page](${name})\n`,
    [`context/${name}`]: `# A page\n\n**Type:** Reference · Answers: what?\n\n${body}\n`,
  };
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return (await checkDocs(root))
    .filter((p) => p.message.includes("over 70 words"))
    .map(({ file, line, hint, message }) => ({ file, line, hint, message }));
}

test("a paragraph over 70 words gets a hint with its line, not a failure", async () => {
  assert.deepEqual(await hints(words(70)), []);
  assert.deepEqual(await hints(`${words(40)}\n${words(31)}`), [
    {
      file: "context/features/facts.md",
      line: 5,
      hint: true,
      message:
        "1 paragraph over 70 words (the longest has 71): say the answer first, then use short sections and lists",
    },
  ]);
});

test("several long paragraphs make one hint, at the first of them", async () => {
  const found = await hints(`Short.\n\n${words(80)}\n\n- ${words(90)}`);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.line, 7);
  assert.match(found[0].message, /^2 paragraphs .*longest has 90\)/);
});

test("each list item counts on its own; tables, code and headings are not paragraphs", async () => {
  assert.deepEqual(
    await hints(
      [
        `- ${words(50)}\n- ${words(50)}`,
        `1. ${words(50)}\n2. ${words(50)}`,
        `| a |\n| - |\n| ${words(80)} |`,
        "```text\n" + words(80) + "\n```",
        `## ${words(80)}`,
      ].join("\n\n"),
    ),
    [],
  );
});
