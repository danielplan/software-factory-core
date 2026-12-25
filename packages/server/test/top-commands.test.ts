import assert from "node:assert/strict";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { templateFolder } from "@software-factory/knowledge-base";

import { topCommand } from "../src/top-commands.ts";

// The commands that answer and end before the server starts: help, the
// knowledge base's checks, and a word that is no command and no folder.

async function said(args: string[], from: string) {
  const lines: string[] = [];
  const code = await topCommand(args, from, (line) => lines.push(line));
  return { code, said: lines.join("\n") };
}

test("help is printed, never taken for a folder; a folder or nothing starts the factory", async () => {
  const here = mkdtempSync(join(tmpdir(), "top-"));
  mkdirSync(join(here, "shop"));
  for (const args of [["help"], ["--help"], ["-h"]]) {
    const { code, said: text } = await said(args, here);
    assert.equal(code, 0);
    assert.match(text, /software-factory check-docs/);
    assert.match(text, /software-factory card depends/);
  }
  const unknown = await said(["hlep"], here);
  assert.equal(unknown.code, 2);
  assert.match(unknown.said, /no command or folder “hlep”/);
  for (const args of [
    [],
    ["shop"],
    ["new", "idea"],
    ["card", "list"],
    ["card", "list", "--colour"],
    ["prototype", "7", "--business", "bakery"],
    ["upgrade"],
    ["--port", "4400"],
    ["--port=4400", "--no-open", "--local"],
    ["shop", "--headless", "--extensions", "factory,signals"],
  ])
    assert.equal((await said(args, here)).code, null);
  for (const args of [["--version"], ["-v"], ["version"], ["shop", "-v"]]) {
    const version = await said(args, here);
    assert.equal(version.code, 0);
    assert.match(version.said, /^\d+\.\d+\.\d+/);
  }
});

test("an option a command does not know is said in a line, with its usage, and ends with 2", async () => {
  const here = mkdtempSync(join(tmpdir(), "top-"));
  const cases: [string[], RegExp][] = [
    [["--colour"], /^There is no option “--colour” for software-factory\./],
    [["-x"], /^There is no option “-x” for software-factory\./],
    [["--port"], /^The option “--port” needs a value: --port <value>\./],
    [["--port", "--local"], /^The option “--port” needs a value/],
    [["--no-open=yes"], /^The option “--no-open” takes no value\./],
    [["new", "idea", "--fast"], /no option “--fast” for software-factory new/],
    [
      ["upgrade", "--force"],
      /no option “--force” for software-factory upgrade/,
    ],
    [["check", "--all"], /no option “--all” for software-factory check\./],
    [["check-docs", "--x"], /no option “--x” for software-factory check-docs/],
    [["rules", "--x"], /no option “--x” for software-factory rules/],
    [["verify", "--all"], /no option “--all” for software-factory verify/],
    [["check-format", "--x"], /for software-factory check-format/],
    [
      ["app-token", "--old"],
      /no option “--old” for software-factory app-token/,
    ],
    // A port that is no port: said, never the server failing on it.
    [
      ["--port", "abc"],
      /^The option “--port” takes a port, a whole number from 1 to 65535: --port 4300\./,
    ],
    [["--port", "99999"], /takes a port/],
    [["--port=-1"], /takes a port/],
    [["--port", "0"], /takes a port/],
    [["--port", "4300.5"], /takes a port/],
    [["new", "idea", "--port", "x"], /takes a port/],
    [[".", "--headless", "--port", "70000"], /takes a port/],
  ];
  for (const [args, problem] of cases) {
    const { code, said: text } = await said(args, here);
    assert.equal(code, 2, args.join(" "));
    assert.match(text, problem);
    // The command's own usage, not the whole help, and where the rest is.
    assert.match(text, /\n\nsoftware-factory /);
    assert.match(text, /All the commands: software-factory help$/);
    assert.doesNotMatch(text, /software-factory card depends/);
  }
  // Help anywhere is help.
  assert.equal((await said(["check", "--help"], here)).code, 0);
});

test("the command itself: the version, and an unknown option without a stack trace", async () => {
  const bin = join(import.meta.dirname, "..", "bin", "software-factory.ts");
  // Each call loads the whole command: side by side, not one after another.
  const run = (args: string[]) =>
    new Promise<{ status: unknown; stdout: string; stderr: string }>((done) => {
      execFile(
        process.execPath,
        [bin, ...args],
        { cwd: mkdtempSync(join(tmpdir(), "bin-")) },
        (error, stdout, stderr) => {
          done({ status: error ? error.code : 0, stdout, stderr });
        },
      );
    });
  const each = (
    calls: string[][],
    check: (args: string[], said: Awaited<ReturnType<typeof run>>) => void,
  ) =>
    Promise.all(
      calls.map(async (args) => {
        check(args, await run(args));
      }),
    );
  const versions = [
    ["--version"],
    ["card", "-v"],
    ["card", "--version"],
    ["prototype", "-v"],
    ["prototype", "--version"],
  ];
  const wrongs = [
    ["--colour"],
    ["--port"],
    ["--port", "abc"],
    ["--port", "99999"],
    ["--port", "-1"],
    ["--port=-1"],
    ["card", "list", "--colour"],
    ["card", "list", "--on", "3"],
    ["prototype", "list", "--x"],
  ];
  await each(versions, (args, version) => {
    assert.equal(version.status, 0, args.join(" "));
    assert.match(version.stdout, /^\d+\.\d+\.\d+\n$/);
  });
  await each(wrongs, (args, wrong) => {
    assert.equal(wrong.status, 2, args.join(" "));
    assert.match(wrong.stdout, /^There is no option|^The option/);
    assert.doesNotMatch(wrong.stdout + wrong.stderr, /\n {4}at |node:internal/);
  });
});

test("check-docs runs the knowledge base's checks of the project's docs", async () => {
  const outside = await said(
    ["check-docs"],
    mkdtempSync(join(tmpdir(), "none-")),
  );
  assert.equal(outside.code, 1);
  assert.match(outside.said, /no factory here/);

  const project = mkdtempSync(join(tmpdir(), "kb-"));
  mkdirSync(join(project, "factory"), { recursive: true });
  writeFileSync(join(project, "factory", "factory.json"), "{}");
  // A factory from before 0.6.0, not upgraded yet, is told so.
  assert.match(
    (await said(["check-docs"], project)).said,
    /no knowledge base yet/,
  );

  mkdirSync(join(project, "docs", "explanation"), { recursive: true });
  const index =
    "# Docs\n\n**Type:** Index · Answers: where is what?\n\n[Why](explanation/why.md)";
  writeFileSync(
    join(project, "docs", "index.md"),
    `${index} · [missing](nowhere.md)\n`,
  );
  // A page outside the sections fails; a long page only gets a hint.
  writeFileSync(join(project, "docs", "notes.md"), "# Notes\n");
  writeFileSync(
    join(project, "docs", "explanation", "why.md"),
    `# Why\n\n**Type:** Explanation · Answers: why?\n\n${"word ".repeat(1300)}\n`,
  );
  const broken = await said(["check-docs"], project);
  assert.equal(broken.code, 1);
  assert.match(broken.said, /docs\/index\.md/);
  assert.match(
    broken.said,
    /docs\/notes\.md: Page outside the Diátaxis sections/,
  );
  assert.match(
    broken.said,
    /Hint: docs\/explanation\/why\.md: Long page \(13\d\d words\)/,
  );
  assert.match(broken.said, /problem\(s\) in the knowledge base/);
  // It keeps its shape: the sections' indexes it lacks are problems too.
  assert.match(
    broken.said,
    /docs\/decisions\/index\.md: Missing page of the knowledge base's shape/,
  );

  // In shape, with only the hint left: the check holds.
  cpSync(join(templateFolder, "context"), join(project, "docs"), {
    recursive: true,
    force: false,
  });
  writeFileSync(
    join(project, "docs", "index.md"),
    `${readFileSync(join(templateFolder, "context", "index.md"), "utf8")}\n[Why](explanation/why.md)\n`,
  );
  rmSync(join(project, "docs", "notes.md"));
  const fine = await said(["check-docs"], project);
  assert.equal(fine.code, 0);
  assert.match(fine.said, /Hint: /);

  // A new record leaves the list behind, until --write writes it.
  writeFileSync(
    join(project, "docs", "decisions", "0962-spot.md"),
    "---\nstatus: accepted\ndate: 2026-03-01\ndecision-makers: us\n---\n\n# Spot\n\n## Context and Problem Statement\n\n## Considered Options\n\n## Decision Outcome\n",
  );
  const stale = await said(["check-docs"], project);
  assert.equal(stale.code, 1);
  assert.match(stale.said, /check-docs --write/);
  const written = await said(["check-docs", "--write"], project);
  assert.equal(written.code, 0);
  assert.match(written.said, /Wrote the list of decisions/);
});
