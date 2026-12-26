// What a step is told its copy has where the owner's keys and accounts are
// missing: the stand-ins the factory switched on (and the
// made-up sign-in some offer), and the real AI (#649, #608).

import { join } from "node:path";

import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  Situations,
} from "@software-factory/core";

import { realAiFile } from "../../../outside/closed-copy.ts";

import { realAiOf, standInsOf, tryItOf, type Started } from "./copy-servers.ts";

// The products among these that the factory started for the step.
const startedOnly = <T extends { id: string }>(
  products: T[],
  started: Started[],
): T[] => products.filter((one) => started.some((now) => now.id === one.id));

// The stand-ins the factory switched on for the step, said with what they
// stand in for, so a flow behind an AI service or the code host is clicked
// through against them. "" when the step has none running.
export function standInsSection(
  copy: string,
  available: Available,
  started: Started[],
): string {
  const running = startedOnly(standInsOf(copy, available), started);
  if (running.length === 0) return "";
  const lines = running.map(
    (one) =>
      `- **${one.name}** (\`${one.id}\`): ${one.about}${signInLine(one.signIn)}`,
  );
  return `
Stand-ins are switched on in these products for this step, in place of what needs a key or an outside account. Say on the page that they stood in:

${lines.join("\n")}
`;
}

// The made-up login a product offers for the check, said so the agent signs
// in on the product's real sign-in page. A feature behind sign-in is then not
// limited.
function signInLine(signIn?: { user: string; password: string }): string {
  if (!signIn) return "";
  return [
    `\n  Stand-in sign-in: user \`${signIn.user}\`, password \`${signIn.password}\`.`,
    `It is for features behind sign-in, on the product's own sign-in page.`,
    `Say on the page that you used it.`,
    `Never make an account yourself.`,
  ].join("\n  ");
}

// The real AI of the products that can have it: made up in a copy unless it
// is what is tried (decision 0993); "{copy}" in what a product says is the
// copy's folder. "" when the step has none running.
export function realAiSection(
  copy: string,
  available: Available,
  started: Started[],
): string {
  const running = startedOnly(realAiOf(copy, available), started);
  if (running.length === 0) return "";
  const filled = (text: string) => text.replaceAll("{copy}", copy);
  const lines = running.map(
    (one) =>
      `- **${one.name}** (\`${one.id}\`): ${filled(one.about)}\n  Bring it into a situation: ${filled(one.how)}`,
  );
  return `
The AI is made up in your copy too. Only when how the AI behaves is what the card is about, switch the real one on for this copy: create \`${realAiFile(copy)}\`, then restart the product. A made-up answer proves nothing about the real AI. It can be had in:

${lines.join("\n")}
`;
}

// The situations the products have, in one line. "" when none.
export function situationsLine(copy: string, available: Available): string {
  const loaded = loadFactory(join(copy, FACTORY_FOLDER), available);
  if ("problem" in loaded) return "";
  const names = new Situations(() => loaded.products)
    .names()
    .map((one) => one.key.replaceAll("-", " "));
  return names.length === 0
    ? ""
    : `\nYou can start with: ${names.join(", ")}.\n`;
}

// For the products that declare how a situation is made (`tryIt`): what
// Try it may give `done`, so the owner's "Try it" on the card makes it (#686).
export function tryItSection(
  copy: string,
  available: Available,
  started: Started[],
): string {
  const running = startedOnly(tryItOf(copy, available), started);
  if (running.length === 0) return "";
  const lines = running.map(
    (one) => `- **${one.name}** (\`${one.id}\`): ${one.about}`,
  );
  return `
The owner can press Try it on the card: the factory starts the card's version in a copy and makes a situation there.
You may give \`done\` an \`open\` (a page's path) and a \`set_up\` (the situation, in these words; add \`real AI\` when how the AI behaves is what is tried):

${lines.join("\n")}
`;
}
