// A picture an agent opens waits until its browser is done. An agent often
// asks for a screenshot and for the picture in one go, and would otherwise
// look before it is saved, or see the one saved there before. Every call of
// this browser passes through here; before a picture is opened, the agent's
// hook asks here (the core's picture-hold.ts) and is answered once no call
// is unanswered. A screenshot that saved nothing new at a path where an
// older picture is, is remembered: opening it then is refused.

import { statSync } from "node:fs";
import { resolve } from "node:path";

import { mcpProxy, type Passing } from "./mcp-proxy.ts";

const PATH = "/hold-picture";
const PICTURE = /\.(png|jpe?g|webp|gif)$/i;
// How long to wait for a call the agent made just before, which has not
// arrived yet.
const ARRIVING_MS = 500;
// Longer than the browser's limit for a call, and shorter than the hook's.
const HOLD_LIMIT_MS = 5 * 60_000;

export type Waits = { arrivingMs?: number; limitMs?: number };

// When the file was last written; nothing when there is none.
export const writtenAt = (path: string) =>
  statSync(path, { throwIfNoEntry: false })?.mtimeMs;

const refusal = (why: string) =>
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: why,
    },
  });

type Message = {
  method?: string;
  params?: { name?: string; arguments?: { filename?: string } };
};

// The calls not yet answered, and the pictures that were not saved anew.
function calls(root: string) {
  let pending = 0;
  const idle = new Set<() => void>();
  // By path: when the older picture there was written.
  const old = new Map<string, number>();
  return {
    stillOld: (path: string) => {
      const at = old.get(path);
      return at !== undefined && at === writtenAt(path);
    },
    passing(body: Buffer): Passing {
      let message: Message;
      try {
        message = JSON.parse(body.toString()) as Message;
      } catch {
        return { body };
      }
      const { method, params } = message;
      if (method !== "tools/call") return { body };
      const name =
        params?.name === "browser_take_screenshot"
          ? params.arguments?.filename
          : undefined;
      const path = name ? resolve(root, name) : undefined;
      const before = path ? writtenAt(path) : undefined;
      pending += 1;
      return {
        body,
        over: () => {
          if (path && before !== undefined && writtenAt(path) === before)
            old.set(path, before);
          else if (path) old.delete(path);
          pending -= 1;
          if (pending === 0) for (const done of [...idle]) done();
        },
      };
    },
    // True once no call is unanswered; false when the limit passed first.
    async done(waits: Required<Waits>): Promise<boolean> {
      if (pending === 0)
        await new Promise((go) => setTimeout(go, waits.arrivingMs));
      if (pending === 0) return true;
      return await new Promise((go) => {
        const finish = (answered: boolean) => {
          clearTimeout(timer);
          idle.delete(free);
          go(answered);
        };
        const free = () => {
          finish(true);
        };
        const timer = setTimeout(finish, waits.limitMs, false);
        idle.add(free);
      });
    },
  };
}

// The file the agent's hook asks about: Claude Code's Read and Codex's
// view_image name it differently.
function asked(body: Buffer): string | null {
  const call = JSON.parse(body.toString()) as {
    cwd?: string;
    tool_input?: { file_path?: string; path?: string };
  };
  const file = call.tool_input?.file_path ?? call.tool_input?.path;
  return file && PICTURE.test(file)
    ? resolve(call.cwd ?? process.cwd(), file)
    : null;
}

export async function picturesHeld<
  B extends { url: string; close: () => void },
>(
  browser: B,
  // The folder the browser runs in.
  root: string,
  { arrivingMs = ARRIVING_MS, limitMs = HOLD_LIMIT_MS }: Waits = {},
): Promise<B & { pictureHold: string }> {
  const kept = calls(root);
  const proxy = await mcpProxy(
    new URL(browser.url),
    (body) => kept.passing(body),
    {
      path: PATH,
      answer: async (body) => {
        const path = asked(body);
        if (!path) return "";
        if (!(await kept.done({ arrivingMs, limitMs })))
          return refusal(
            "The browser has not answered yet, so there is no new picture to open.",
          );
        return kept.stillOld(path)
          ? refusal(
              `There is no new picture: no new one was saved at ${path}, and the file there is from an earlier screenshot. Take the screenshot again.`,
            )
          : "";
      },
    },
  );
  return {
    ...browser,
    url: proxy.url,
    pictureHold: new URL(PATH, proxy.url).href,
    close: () => {
      proxy.close();
      browser.close();
    },
  };
}
