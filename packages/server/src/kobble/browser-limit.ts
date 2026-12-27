// A browser that stops answering would hold its kobold for as long as it
// stays silent (#842). Every tool call reaches it through the factory and
// gets a limit: past it the call ends with a plain message, and the browser's
// server is killed and started again. The kobold keeps its conversation with
// it (the factory opens it again on the new server); the page is lost. An
// agent is told the limit before it starts: in the tools a call can run long
// in, and by the builder's prompt (browserLimitNote).

import { mcpProxy, type Passing } from "./mcp-proxy.ts";

const CALL_LIMIT_MS = 2 * 60_000;

// The tools whose calls run as long as what they are asked to do.
const LONG_TOOLS = new Set([
  "browser_evaluate",
  "browser_run_code_unsafe",
  "browser_wait_for",
]);

export function browserLimitNote(limitMs: number = CALL_LIMIT_MS): string {
  return `One browser call may take ${seconds(limitMs)} at most: past that the browser is restarted and the open page is lost. Split longer work into several calls.`;
}

function seconds(ms: number): string {
  return `${String(Math.ceil(ms / 1000))} seconds`;
}

// One browser server: `close` asks it to end, `kill` ends it and what it
// started, answering or not.
export type Running = { url: string; close: () => void; kill: () => void };

type Message = { id?: unknown; method?: string };

export async function limitedBrowser(
  start: () => Promise<Running>,
  limitMs: number = CALL_LIMIT_MS,
): Promise<{
  url: string;
  close: () => void;
  // What the page the client has open says now; null when it has none.
  look: () => Promise<string | null>;
}> {
  const browser = restartable(start);
  const { server } = await browser.current();
  const sessions = sessionsKept(limitMs);
  const proxy = await mcpProxy(new URL(server.url), async (body, headers) => {
    const message = messageOf(body);
    const now = await browser.current();
    const passing = await sessions.passing(headers["mcp-session-id"], {
      body,
      method: message.method,
      url: now.server.url,
      number: now.number,
    });
    if (message.method === "tools/list")
      return { ...passing, change: (said) => limitTold(said, limitMs) };
    return message.method === "tools/call" && message.id !== undefined
      ? { ...passing, ...browser.limited(now.number, message.id, limitMs) }
      : passing;
  });
  return {
    url: proxy.url,
    close: () => {
      proxy.close();
      browser.close();
    },
    look: async () => {
      const now = await browser.current();
      const id = await sessions.latest(now.number);
      return id ? await snapshotOf(now.server.url, id, limitMs) : null;
    },
  };
}

// The accessibility snapshot of the client's page, asked in its own session,
// so the page stays open as it is.
async function snapshotOf(
  url: string,
  session: string,
  limitMs: number,
): Promise<string | null> {
  const answer = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      [SESSION]: session,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `look-${String(Date.now())}`,
      method: "tools/call",
      params: { name: "browser_snapshot", arguments: {} },
    }),
    signal: AbortSignal.timeout(limitMs),
  });
  const read = JSON.parse(jsonOf(await answer.text())) as {
    result?: { content?: { text?: string }[] };
  };
  const text = read.result?.content?.map((one) => one.text ?? "").join("\n");
  return text ?? null;
}

// The message in an answer: an event of a stream, or plain JSON.
function jsonOf(said: string): string {
  return /^data: (.*)$/m.exec(said)?.[1] ?? said;
}

// The list of tools, with the limit said in those a call can run long in.
function limitTold(said: string, limitMs: number): string {
  const json = jsonOf(said);
  let read: { result?: { tools?: { name: string; description?: string }[] } };
  try {
    read = JSON.parse(json) as typeof read;
  } catch {
    return said;
  }
  for (const tool of read.result?.tools ?? [])
    if (LONG_TOOLS.has(tool.name))
      tool.description = `${tool.description ?? ""}\n\n${browserLimitNote(limitMs)}`;
  return said.replace(json, () => JSON.stringify(read));
}

function messageOf(body: Buffer): Message {
  try {
    return JSON.parse(body.toString()) as Message;
  } catch {
    return {};
  }
}

// The answer to a call that was given up on, as the browser's tools answer.
function stopped(id: unknown, limitMs: number): string {
  const text = `The browser stopped answering (no answer within ${seconds(limitMs)}), so Kobble restarted it. Open the page again and carry on; what was on it is lost. ${browserLimitNote(limitMs)}`;
  return JSON.stringify({
    jsonrpc: "2.0",
    id,
    result: { content: [{ type: "text", text }], isError: true },
  });
}

// Every call still waiting ends, with its own words.
function giveUp(calls: Set<AbortController>): void {
  for (const call of calls) call.abort();
  calls.clear();
}

// The server running now, numbered from the first; a new one when a call
// passed its limit.
function restartable(start: () => Promise<Running>) {
  let number = 0;
  let server: Promise<Running> | null = null;
  let closed = false;
  const calls = new Set<AbortController>();
  const current = async () => {
    if (closed) throw new Error("The browser is closed.");
    const at = number;
    server ??= start().catch((error: unknown) => {
      // The next call tries again.
      server = null;
      throw error;
    });
    return { server: await server, number: at };
  };
  const restart = (of: number) => {
    if (of !== number || closed) return;
    number += 1;
    const old = server;
    server = null;
    giveUp(calls);
    void old?.then((one) => {
      one.kill();
    });
    current().catch(() => {
      // Said to the next call, which tries again.
    });
  };
  return {
    current,
    // What makes one call end at the limit, and restart the server.
    limited(of: number, id: unknown, limitMs: number) {
      const call = new AbortController();
      calls.add(call);
      if (of !== number) call.abort();
      const timer = setTimeout(() => {
        restart(of);
      }, limitMs);
      return {
        signal: call.signal,
        instead: stopped(id, limitMs),
        over: () => {
          clearTimeout(timer);
          calls.delete(call);
        },
      };
    },
    close: () => {
      closed = true;
      giveUp(calls);
      server?.then(
        (one) => {
          one.close();
        },
        () => {
          // It never started.
        },
      );
    },
  };
}

const SESSION = "mcp-session-id";

// A conversation the client has with the browser: its first words, and the
// session it has on the server of that number.
type Session = { hello: Buffer; number: number; id: Promise<string> };

// The client keeps the session id it was first given; a restarted server
// does not know it, so the factory says the first words again and passes
// each message on under the new one.
function sessionsKept(limitMs: number) {
  const kept = new Map<string, Session>();
  return {
    // The last session opened, on the server of that number.
    async latest(number: number): Promise<string | null> {
      const session = [...kept.values()].findLast(
        (one) => one.number === number,
      );
      return session ? await session.id : null;
    },
    async passing(
      asked: string | undefined,
      message: {
        body: Buffer;
        method: string | undefined;
        url: string;
        number: number;
      },
    ): Promise<Passing> {
      const { body, method, number } = message;
      const to = new URL(message.url);
      if (!asked && method === "initialize")
        return {
          body,
          to,
          heard: (answer) => {
            const id = answer.get(SESSION);
            if (id)
              kept.set(id, { hello: body, number, id: Promise.resolve(id) });
            return {};
          },
        };
      const session = asked ? kept.get(asked) : undefined;
      if (!asked || !session) return { body, to };
      if (session.number !== number) {
        session.number = number;
        session.id = openAgain(to, session.hello, limitMs);
        session.id.catch(() => {
          session.number = -1;
        });
      }
      return {
        body,
        to,
        headers: { [SESSION]: await session.id },
        heard: (answer): Record<string, string> =>
          answer.has(SESSION) ? { [SESSION]: asked } : {},
      };
    },
  };
}

async function openAgain(
  url: URL,
  hello: Buffer,
  limitMs: number,
): Promise<string> {
  const say = async (body: string, session: Record<string, string>) => {
    const answer = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...session,
      },
      body,
      signal: AbortSignal.timeout(limitMs),
    });
    await answer.text();
    return answer;
  };
  const id = (await say(hello.toString(), {})).headers.get(SESSION);
  if (!id) throw new Error("The restarted browser opened no session.");
  await say(
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    { [SESSION]: id },
  );
  return id;
}
