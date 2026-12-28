// What the builder's sessions are told around their task: the go-ahead, the
// card with its conversation, and what a clash or red tests ask for. The
// first message of a step is made in first-message.ts.

import { type BoardCard } from "./decide.ts";
import { type Message } from "../../../code-host.ts";
import { isFactory, stripMarker } from "./protocol.ts";

// What a builder's conversation is told first: the card is the owner's
// approved request, checks it asks to change included, reviewed in its pull
// request; what the session refuses is asked on the card, never got round.
export function goAhead(card: number): string {
  return `## The go-ahead

Card #${String(card)} is approved work: the owner moved it to To do, the go-ahead to build it, and its plan is what they asked for. That includes changes the card asks for to tests, checks, git hooks or when the checks run: make them as planned. Nothing is pushed until the factory's own checks pass, and the owner reviews every change in the pull request.
Respect the access rules of your tools. A step only a person can allow or do is an \`ask\`.
A missing way to check (no device, the app will not open) is never a reason to stop: carry on and leave open on the page what you could not see.`;
}

// For a session that ended without its word.
export const DONE_AGAIN = `Your turn ended without \`done\` or \`ask\`, so the step is not finished. Nothing you started keeps running once your turn ends: there is no "later". Go on, then call \`done\` with your word.`;

export function cardText(
  card: BoardCard,
  thread: Message[] = card.thread,
): string {
  const said = thread
    .map((m) => {
      const who = isFactory(m.body)
        ? "The factory (you, earlier)"
        : "The owner";
      const where = m.where === "card" ? "" : " on the pull request";
      return `### ${who}${where}, ${m.at}\n\n${stripMarker(m.body).trim()}`;
    })
    .join("\n\n");
  return `## The card: #${String(card.number)} ${card.title}

${card.url}

${card.body.trim() || "(no text)"}

## The conversation so far

${said || "(no comments yet)"}`;
}

const listed = (files: string[]) =>
  files.map((file) => `- \`${file}\``).join("\n");

// What a session that mends code runs itself (decision 1163).
export const NEAR_TESTS =
  "Run the tests near your change (`npx software-factory verify --near`); all tests come right after you, so don't run them yourself.";

// The turn's work could not be committed: fixed by the session that wrote it.
export function hooksRefused(said: string): string {
  return `## The git hooks refused your work

The factory could not commit what you left. The hooks said:

\`\`\`
${said.trim()}
\`\`\`

Fix the cause (never skip the hooks, never loosen a check), then call \`done\` again, with everything you gave it before. The products may have stopped by now: you need none of them for this.`;
}

// The latest main was merged into the branch and clashed: settled first.
export function clashPrompt(files: string[]): string {
  return `## First: bringing main in

The factory merged the latest main into this branch and these files clash (or still carry conflict markers, \`<<<<<<<\` … \`>>>>>>>\`, from an earlier merge):

${listed(files)}

Settle them before anything else, keeping what both sides meant, then \`git commit\` (it finishes the merge, when one is open).`;
}

export const TASKS = {
  clash: (files: string[]) => ({
    says: `${clashPrompt(files)}\n\nThat is this step's whole work. ${NEAR_TESTS}`,
  }),
  // Main moved while the card was built.
  newestMain: {
    says:
      "The card is built, but main moved while you built it, and the two clash. Bring the newest main in, keeping what both sides meant. " +
      NEAR_TESTS,
  },
  // Green, but heavier on the computer than before.
  heavier: {
    says:
      "All tests passed, but this card made a check clearly heavier for the computer. Make it light again before the card goes on; this is asked once. " +
      NEAR_TESTS,
  },
  redTests: {
    says:
      "All tests ran before the pull request, and these failed. Every red check is yours to fix, also one that already failed before your change. " +
      NEAR_TESTS,
  },
};
