// What the persona did in the browser, moment by moment: the persona agent
// reaches the browser (Playwright's MCP server) through this recorder,
// which passes every message on unchanged and keeps, for each tool the
// agent used, the Playwright code it ran (with the values typed), the page
// it was on after, and what the console got meanwhile: the failed requests
// (request-watch.ts) and the errors. The runner says which moment the
// persona is at ("Step 3: …"); each action belongs to that moment.

import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

import type { ReproAction, ReproRequest } from "@software-factory/core";

import { type McpProxy, mcpProxy } from "../../kobble/mcp-proxy.ts";
import { isRequestLine, requestOf } from "../../kobble/request-watch.ts";

export type Recorded = {
  actions: ReproAction[];
  requests: ReproRequest[];
  errors: string[];
};

// A tool's answer, as the recorder reads it.
export type ToolAnswer = { text: string; isError: boolean };

const CODE = /### Ran Playwright code\n```js\n([\s\S]*?)\n```/;
const PAGE = /^- Page URL: (.+)$/m;
const CONSOLE = /New console entries: (\S+?)#L(\d+)(?:-L(\d+))?/;
const ERROR_MARK = "[ERROR]";
const FAILED_LOAD = "Failed to load resource";
// The picture the persona saves after each step: "d2-3.png", day 2's third.
const SHOT = /d\d+-(\d+)\.png$/;
// Tools that only take the picture: not part of what the persona did.
const PICTURE = "browser_take_screenshot";

export class BrowserRecorder {
  // The moment the persona is at now, from 1 over all the test's days. The
  // runner sets it when a day starts and when the persona writes "Step N:";
  // each step's picture moves it on to the next.
  moment = 1;
  // The day's first moment, from 1 over all the days.
  first = 1;
  private readonly kept = new Map<number, Recorded>();
  private readonly target: URL;
  private readonly folder: string;
  private proxy: McpProxy | null = null;

  constructor(target: string, folder: string) {
    this.target = new URL(target);
    this.folder = folder;
  }

  get url(): string {
    return this.proxy?.url ?? "";
  }

  async start(): Promise<this> {
    this.proxy = await mcpProxy(this.target, (body) => {
      const moment = this.moment;
      const call = toolCallOf(body);
      if (!call) return { body };
      return {
        body,
        answered: (said) => {
          const tool = answerOf(said, call.id);
          if (tool) this.record(moment, call, tool);
        },
      };
    });
    return this;
  }

  close(): void {
    this.proxy?.close();
  }

  // What was recorded at a moment.
  at(moment: number): Recorded {
    return this.kept.get(moment) ?? { actions: [], requests: [], errors: [] };
  }

  // A tool the persona used at a moment, and its answer; the picture after
  // a step ends that step's moment.
  record(moment: number, call: ToolCall, answer: ToolAnswer): void {
    const kept = this.at(moment);
    if (call.name === PICTURE) this.pictured(call.shot);
    else {
      const action = actionOf(call.name, answer);
      if (action) kept.actions.push(action);
    }
    const { requests, errors } = this.consoleOf(answer.text);
    kept.requests.push(...requests);
    kept.errors.push(...errors.filter((one) => !kept.errors.includes(one)));
    this.kept.set(moment, kept);
  }

  // The picture after a step: the next step's moment begins.
  private pictured(file: string | undefined): void {
    const step = SHOT.exec(file ?? "")?.[1];
    if (step) this.moment = this.first + Number(step);
  }

  // The console lines the answer points at, read from the test's folder.
  private consoleOf(text: string): Omit<Recorded, "actions"> {
    const found = CONSOLE.exec(text);
    if (!found?.[1]) return { requests: [], errors: [] };
    const from = Number(found[2]);
    const to = Number(found[3] ?? found[2]);
    let lines: string[];
    try {
      lines = readFileSync(join(this.folder, basename(found[1])), "utf8")
        .split("\n")
        .slice(from - 1, to);
    } catch {
      return { requests: [], errors: [] };
    }
    const requests = lines.map(requestOf).filter((one) => one !== null);
    const errors = lines
      .filter((line) => line.includes(ERROR_MARK) && !isRequestLine(line))
      .map((line) => line.slice(line.indexOf(ERROR_MARK) + ERROR_MARK.length))
      .map((line) => line.trim())
      // A failed load the watch reported as a request is said once.
      .filter(
        (line) =>
          !line.startsWith(FAILED_LOAD) ||
          !requests.some((request) => line.includes(request.url)),
      );
    return { requests, errors };
  }
}

// What the persona did with a tool: the code it ran, or why it failed;
// none for a tool that only looks.
function actionOf(tool: string, answer: ToolAnswer): ReproAction | null {
  const code = CODE.exec(answer.text)?.[1]?.trim() ?? null;
  if (!code && !answer.isError) return null;
  return {
    tool,
    code,
    page: PAGE.exec(answer.text)?.[1]?.trim() ?? null,
    failed: answer.isError ? answer.text.trim().slice(0, 400) : null,
  };
}

// The tool a message calls ({"method":"tools/call","params":{"name":…}}),
// or null for any other message.
export type ToolCall = {
  id: string | number;
  name: string;
  // The picture's file, for a screenshot.
  shot?: string;
};

export function toolCallOf(body: Buffer): ToolCall | null {
  try {
    const message = JSON.parse(body.toString()) as {
      id?: string | number;
      method?: string;
      params?: { name?: string; arguments?: { filename?: unknown } };
    };
    if (message.method !== "tools/call" || message.id === undefined)
      return null;
    const shot = message.params?.arguments?.filename;
    return {
      id: message.id,
      name: message.params?.name ?? "tool",
      ...(typeof shot === "string" ? { shot } : {}),
    };
  } catch {
    return null;
  }
}

// The answer to a call, from a JSON reply or from the events of a stream
// ("data: {…}" lines).
export function answerOf(said: string, id: string | number): ToolAnswer | null {
  const messages = said.trimStart().startsWith("{")
    ? [said]
    : said
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5));
  for (const message of messages) {
    const answer = parsed(message);
    if (answer?.id !== id || !answer.result) continue;
    const text = (answer.result.content ?? [])
      .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
      .join("\n");
    return { text, isError: answer.result.isError === true };
  }
  return null;
}

type Answer = {
  id?: string | number;
  result?: {
    content?: { type?: string; text?: string }[];
    isError?: boolean;
  };
};

function parsed(message: string): Answer | null {
  try {
    return JSON.parse(message) as Answer;
  } catch {
    return null;
  }
}
