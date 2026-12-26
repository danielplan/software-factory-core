// Claude Code's try-out in the copy: read-only, with the browser as its only
// other tool, in the copy so it can find its way around the product. The time
// limit only catches a try-out that hangs: one more short turn in the same
// conversation then asks for what it has.

import type { Claude } from "@software-factory/core";

import { browserMcp, type Browser } from "../../kobble/browser.ts";
import { CopyProblem, type TryCopy } from "../../plugs/work.ts";
import { TIME_IS_UP, tryOutInstructions } from "./try-out-prompt.ts";

export const TRY_OUT_LIMIT_MS = 60 * 60_000;
const TIME_IS_UP_MS = 2 * 60_000;

export async function converse(
  claude: Claude,
  on: {
    prompt: string;
    session: string;
    copy: TryCopy;
    browser: Browser;
    limitMs: number;
    // The team pressed Stop.
    stopped: () => boolean;
  },
): Promise<string> {
  const { session, copy, browser } = on;
  const time = { up: false };
  const base = {
    cwd: copy.path,
    readOnly: true,
    tools: ["Read", "Grep", "Glob"],
    deny: ["Read(**/.env*)"],
    mcp: browserMcp(browser.url),
    instructions: tryOutInstructions(),
    once: true,
  };
  let result = await claude.run({
    agent: "sorter",
    ...base,
    prompt: on.prompt,
    session: { id: session, resume: false },
    timeLimitMs: on.limitMs,
    onActivity: (line) => {
      if (/time limit/i.test(line)) time.up = true;
    },
  });
  if (!result.ok && time.up && !on.stopped())
    result = await claude.run({
      agent: "sorter",
      ...base,
      prompt: TIME_IS_UP,
      session: { id: session, resume: true },
      timeLimitMs: TIME_IS_UP_MS,
      onActivity: () => undefined,
    });
  if (!result.ok)
    throw new CopyProblem(
      `Claude Code could not try it out: ${result.error ?? "no reason given"}.`,
    );
  return result.text;
}
