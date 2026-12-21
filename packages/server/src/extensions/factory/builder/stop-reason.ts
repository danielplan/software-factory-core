// A step that stops says on the card what stopped it and what has to happen
// next. An agent's answer that stops the card without both, or with a status
// its step does not offer, is asked once more in the same conversation; with
// still no reason, the card says so and shows the agent's words as its last
// notes. An owner question says both by itself. Answers that pass, send the
// work back or go on are left as they are.

import type { ClaudeResult } from "@software-factory/core";

import { ownerAsk, readStatusLine } from "./protocol.ts";

// The statuses that stop nothing when the step offers them.
const GOES_ON = ["done", "back", "continue", "already-done", "already-fixed"];

const OFFERS = "End with exactly one of these last lines: ";

// The statuses an agent stops a step with on purpose.
function namesStop(status: string | null): status is "blocked" | "setup" {
  return status === "blocked" || status === "setup";
}

function offering(statuses: string[]): string {
  const lines = statuses.map((s) => `\`STATUS: ${s}\``).join(" or ");
  return `${OFFERS}${lines}.`;
}

// The statuses a prompt offers, and the reason it asks of a stop (prompts.ts).
export function answerSection(statuses: string[]): string {
  const stops = statuses.some(namesStop)
    ? `\n\nWhen you stop without asking the owner a question, say it in two lines before the status: \`Stopped:\` what stopped you, and \`Next:\` what has to happen next.`
    : "";
  return `## Your answer\n\n${offering(statuses)}${stops}`;
}

// The statuses the prompt offers; none when it names none.
export function offeredIn(prompt: string): string[] {
  const at = prompt.lastIndexOf(OFFERS);
  if (at === -1) return [];
  const [line = ""] = prompt.slice(at).split("\n");
  return [...line.matchAll(/STATUS: ([a-z-]+)/g)].map((m) => m[1] ?? "");
}

function saysWhy(answer: string): boolean {
  const { status, text } = readStatusLine(answer);
  if (status === "blocked" && ownerAsk(text)) return true;
  return ["stopped", "next"].every((word) =>
    new RegExp(`^[ \\t>*_-]*${word}:[ \\t*_]*\\S`, "im").test(text),
  );
}

function goesOn(answer: string, offered: string[]): boolean {
  const { status } = readStatusLine(answer);
  if (!status || !GOES_ON.includes(status)) return false;
  return offered.length === 0 || offered.includes(status);
}

// Whether the answer stops the card and is to be asked about.
function toAsk(answer: string, offered: string[]): boolean {
  if (offered.length === 0 || goesOn(answer, offered)) return false;
  const { status } = readStatusLine(answer);
  return !status || !offered.includes(status) || !saysWhy(answer);
}

// An offered stop stays a stop: only its reason is asked for. With another
// status, or none, the agent may also have finished and named it wrong.
function stoppedAsOffered(answer: string, offered: string[]): boolean {
  const { status } = readStatusLine(answer);
  return namesStop(status) && offered.includes(status);
}

function askWhy(first: string, offered: string[]): string {
  const finished = stoppedAsOffered(first, offered)
    ? ""
    : " If the task is in fact finished, give your whole answer for it and end with the right status. Otherwise:";
  return `You stopped without saying why in a way the card can show, or with a status this task does not offer.${finished} Answer with these two lines, then your status:

Stopped: what stopped you
Next: what has to happen next, and who does it

${offering(offered)}`;
}

// What the card gets after asking: the first answer and the one asked for
// (none when that run failed).
function afterAsking(
  first: string,
  second: string | null,
  offered: string[],
): { status: string; text: string } {
  const kept = stoppedAsOffered(first, offered);
  if (!kept && second !== null && goesOn(second, offered)) {
    const read = readStatusLine(second);
    return { status: read.status ?? "", text: read.text };
  }
  const answers = [second, first].filter((one) => one !== null);
  const why = answers.find(saysWhy);
  const stated = readStatusLine(why ?? first).status;
  const status = namesStop(stated) ? stated : "failed";
  const notes = [first, second]
    .filter((one) => one !== null && one !== why)
    .map((one) => readStatusLine(one ?? "").text)
    .filter((one, at, all) => one !== "" && all.indexOf(one) === at)
    .join("\n\n");
  const said = why
    ? readStatusLine(why).text
    : "The agent did not say why it stopped or what has to happen next, also when asked again.";
  return {
    status,
    text: notes ? `${said}\n\n**Its last notes:**\n\n${notes}` : said,
  };
}

// A finished run's answer for the factory, asked about first when it stops
// without its reason. `error`: why the run that asked failed, if it did.
export async function answerAfterAsking(
  result: ClaudeResult,
  prompt: string,
  turn: (text: string, again: boolean) => Promise<ClaudeResult>,
  // How often the run was told to go on (turn.ts).
  tries: number,
): Promise<{ answer: { status: string; text: string }; error?: string }> {
  const offered = offeredIn(prompt);
  // No status line after the nudges (turn.ts) says so in the card's words.
  const first = readStatusLine(result.text).status
    ? result.text
    : `${result.text.trim()}\n\nThe builder stopped ${String(tries)} times without finishing.`;
  if (!result.ok || !toAsk(result.text, offered)) {
    const read = readStatusLine(first);
    return { answer: { status: read.status ?? "failed", text: read.text } };
  }
  const second = await turn(askWhy(result.text, offered), true);
  return {
    answer: afterAsking(first, second.ok ? second.text : null, offered),
    ...(second.ok || !second.error ? {} : { error: second.error }),
  };
}
