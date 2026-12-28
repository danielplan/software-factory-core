// A decision takes its card's number, and the list of decisions is written
// from the records (from 0.16.7). The project's docs/ gets the rule on its
// page about keeping the knowledge base, and the list is written once: what
// it says after a record's link ("partly superseded by 0052") moves into the
// record's status first, so nothing is lost. No record is renamed.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { knowledgeBaseOf } from "@software-factory/core";
import {
  DECISION_INDEX,
  LIST_COMMAND,
  listedRecords,
  listsIn,
  writeDecisionList,
} from "@software-factory/knowledge-base";

import type { Migrated } from "./migrations.ts";

export const NUMBER_RULE = `A decision takes its card's number: card 962 records \`0962-title.md\`; a second
one, or one whose number an older decision has, \`0962b\`, then \`0962c\`. Without
a card, take the pull request's number, or make a card first. The list in
\`decisions/index.md\` is written by \`${LIST_COMMAND}\`, never
by hand.`;

// Where the page was in this release; a later one moves it.
const PAGE = "how-to/maintain-the-knowledge-base.md";
// The paragraph about decision records on that page, up to its blank line.
const ABOUT_RECORDS = /^A decision record has [\s\S]*?(?=\n\n|\n?$)/m;

export function decisionNumbers(root: string): Migrated {
  const docs = knowledgeBaseOf(root);
  const done: string[] = [];
  const left: string[] = [];
  ruleSaid(join(docs, PAGE), done, left);
  listWritten(join(docs, "decisions"), done, left);
  return { done, left };
}

function ruleSaid(file: string, done: string[], left: string[]): void {
  if (!existsSync(file)) return;
  const read = readFileSync(file, "utf8");
  if (read.includes("takes its card's number")) return;
  const paragraph = ABOUT_RECORDS.exec(read)?.[0];
  if (paragraph === undefined) {
    left.push(`Say in docs/${PAGE}: ${NUMBER_RULE.replaceAll("\n", " ")}`);
    return;
  }
  writeFileSync(
    file,
    read.replace(paragraph, () => `${paragraph}\n\n${NUMBER_RULE}`),
  );
  done.push(`docs/${PAGE} says that a decision takes its card's number.`);
}

function listWritten(folder: string, done: string[], left: string[]): void {
  const index = join(folder, DECISION_INDEX);
  if (!existsSync(index)) return;
  const more: string[] = [];
  const listed = [...listsIn(folder).values()].flatMap(listedRecords);
  for (const { file, after } of listed) {
    if (after === "" || !existsSync(join(folder, file))) continue;
    if (!movedIntoRecord(join(folder, file), after)) more.push(file);
  }
  if (more.length > 0) {
    left.push(
      `docs/decisions/index.md says more about ${more.join(", ")} than the record does: move it into the record, then run \`${LIST_COMMAND}\`.`,
    );
    return;
  }
  if (writeDecisionList(folder))
    done.push("The list of decisions is written from the records now.");
}

// What the list says in brackets after a record, made its status; false when
// it cannot be: other words, or a status that says something else.
function movedIntoRecord(file: string, after: string): boolean {
  const note = /^\(([^()\n]+)\)$/.exec(after)?.[1];
  const read = readFileSync(file, "utf8");
  const status = /^status:(.*)$/m.exec(read)?.[1]?.trim();
  if (note === undefined || status === undefined) return false;
  if (status.includes(note)) return true;
  if (status !== "accepted") return false;
  const said = note.includes("superseded") ? note : `accepted, ${note}`;
  writeFileSync(
    file,
    read.replace(/^status:.*$/m, () => `status: ${said}`),
  );
  return true;
}
