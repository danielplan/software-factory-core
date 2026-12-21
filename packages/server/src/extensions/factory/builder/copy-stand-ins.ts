// What the feature check (and Implement, the stand-ins) is told its copy has where the owner's keys and
// accounts are missing: the stand-ins the factory switched on (and the
// made-up sign-in some offer), and the real AI (#649, #608).

import type { Available } from "@software-factory/core";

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
Stand-ins are switched on in these products for this step, in place of what needs a key or an outside account. Click the flows behind them through to the end against these answers, and say in the Result that the answers were stand-ins:

${lines.join("\n")}
`;
}

// The made-up login a product offers for the check, said so the agent signs
// in on the product's real sign-in page. A feature behind sign-in is then not
// limited; it is limited only when the sign-in fails.
function signInLine(signIn?: { user: string; password: string }): string {
  if (!signIn) return "";
  return [
    `\n  Stand-in sign-in: user \`${signIn.user}\`, password \`${signIn.password}\`.`,
    `A feature behind sign-in is not limited: sign in once with it on the product's own sign-in page,`,
    `and say in the Proof that it was a stand-in sign-in ("Mocked: stand-in sign-in").`,
    `Never make an account yourself.`,
    `When this one sign-in fails, stop trying (do not retry or wait on it) and make the check limited, for the owner to confirm by hand.`,
  ].join("\n  ");
}

// The real AI of the products that have it, said for the step: the AI is
// used for real, in a situation made for the feature (#649); "{copy}" in
// what a product says is the copy's folder. "" when the step has none
// running.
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
The real AI is there in these products, with no stand-in.
When the card touches the AI, make the situation the feature needs in your copy's own project,
use the AI as a person would and judge what really happens.
The Proof quotes what was said, and "needs live AI" is no reason to call a promise Not proven.
Keep the runs short, and only when the card touches the AI:

${lines.join("\n")}
`;
}

// What the Result's `### Try it` may say for the products that declare how a
// situation is made (`tryIt`): "Set up" in their words, so "Try it" on the
// card makes it (#686).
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
In your Result, under \`### Try it\`, write \`**Open:**\` (a page's path) and \`**Set up:**\` (the situation, in these words),
as the check-feature skill's try-it page says:

${lines.join("\n")}
`;
}
