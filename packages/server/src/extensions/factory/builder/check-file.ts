// The feature check's result, kept beside the card's run file and committed
// on its branch (`issue-<card>-feature-check.md`), so a job that goes on
// later, or on another computer, has it. The factory owns the file: it writes
// it whole after each check, with the Proof for people to read and the result
// itself as a hidden block, the only part that is read back.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

import {
  CHECK_RESULT,
  type CheckedPromise,
  type CheckResult,
} from "./check-result.ts";
import { runsFolderOf } from "./copy-products.ts";

const START = "<!-- software-factory:check";
const END = "-->";

export const checkFileName = (card: number) =>
  `issue-${String(card)}-feature-check.md`;

const fileOf = (copy: string, card: number) =>
  join(runsFolderOf(copy), checkFileName(card));

export function forgetCheck(copy: string, card: number): void {
  rmSync(fileOf(copy, card), { force: true });
}

// The last check's result; null when the card has none (or one from before
// the factory kept it).
export function readCheck(copy: string, card: number): CheckResult | null {
  const file = fileOf(copy, card);
  if (!existsSync(file)) return null;
  const text = readFileSync(file, "utf8");
  const from = text.lastIndexOf(START);
  const to = text.indexOf(END, from);
  if (from === -1 || to === -1) return null;
  try {
    const read = CHECK_RESULT.safeParse(
      JSON.parse(text.slice(from + START.length, to)),
    );
    return read.success
      ? { ...read.data, promises: read.data.promises ?? [] }
      : null;
  } catch {
    return null;
  }
}

export function writeCheck(
  copy: string,
  card: number,
  result: CheckResult,
  // What the check said was built.
  description = "",
): void {
  const folder = runsFolderOf(copy);
  mkdirSync(folder, { recursive: true });
  // JSON that cannot close the comment it sits in.
  const json = JSON.stringify(result)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
  const page = [
    `# Feature check of card #${String(card)}`,
    // A formatter leaves the agent's words, and the block, as they are.
    "<!-- prettier-ignore-start -->",
    description,
    ...proofText(result, (path) => relative(folder, join(copy, path))),
    `${START} ${json} ${END}`,
    "<!-- prettier-ignore-end -->",
  ];
  writeFileSync(
    fileOf(copy, card),
    `${page.filter((part) => part !== "").join("\n\n")}\n`,
  );
}

function headline(promises: CheckedPromise[]): string {
  const missing = promises.flatMap((one, at) =>
    one.verdict === "proven" ? [] : [String(at + 1)],
  );
  if (missing.length === 0)
    return `It works as intended: all ${String(promises.length)} promises proven.`;
  const word = missing.length === 1 ? "promise" : "promises";
  return `Not proven: ${word} ${missing.join(", ")}.`;
}

function promiseText(
  one: CheckedPromise,
  at: number,
  link: (path: string) => string,
): string {
  const verdict = one.verdict === "proven" ? "Proven" : "Not proven";
  const line = (label: string, text: string | undefined) =>
    text ? [`   - **${label}:** ${text.replace(/\s+/g, " ")}`] : [];
  return [
    `${String(at + 1)}. ${one.promise}`,
    ...line("Did", one.did),
    ...line("Mocked", one.mocked),
    ...line("Saw", one.saw),
    ...(one.screenshots ?? []).map((path) => `     ![](${link(path)})`),
    ...line("Verdict", one.why ? `${verdict}: ${one.why}` : verdict),
    ...line("Look at", one.look_at),
    ...line("Try it", one.try_it),
    ...line("Should see", one.should_see),
  ].join("\n");
}

// The result for people to read.
function proofText(
  result: CheckResult,
  link: (path: string) => string,
): string[] {
  const section = (title: string, text: string | undefined) =>
    text ? [`## ${title}`, text] : [];
  const { promises } = result;
  return [
    ...(promises.length > 0
      ? [
          "## Proof",
          headline(promises),
          promises.map((one, at) => promiseText(one, at, link)).join("\n"),
        ]
      : []),
    ...section("Proof waived by the owner", result.waived),
    ...section("Feature check limited", result.limited),
    ...section(
      "Not checked",
      result.not_checked?.map((line) => `- ${line}`).join("\n"),
    ),
    ...section("Next step", result.next_step?.say),
  ];
}
