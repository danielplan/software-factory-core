// Where a screenshot goes, and what the answer says of it. Playwright's MCP
// saves a short name in the folder it runs in (the copy's top folder) and an
// unnamed picture in its output folder, and names both by a path from there;
// an agent then looks for them in the run's folder and does not find them.
// So a short name is put in the run's folder, and every answer says the
// picture's full path. A screenshot that failed, or was stopped at the time
// limit, saved no picture: its answer says that too, first, so the agent does
// not try to open one.

import { mkdirSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

import { mcpProxy, type Passing } from "./mcp-proxy.ts";

type Folders = {
  // The folder the browser runs in.
  root: string;
  // Where a picture with a short name goes.
  short: string;
  // Where one with no name goes.
  unnamed: string;
};

type Message = {
  method?: string;
  params?: {
    name?: string;
    arguments?: { filename?: string; type?: string };
  };
};

export function shotPath(
  { filename, type }: { filename?: string; type?: string },
  folders: Folders,
  now: Date = new Date(),
): string {
  if (!filename) {
    const stamp = now.toISOString().replace(/[:.]/g, "-");
    return join(folders.unnamed, `page-${stamp}.${type ?? "png"}`);
  }
  return /[/\\]/.test(filename)
    ? resolve(folders.root, filename)
    : join(folders.short, filename);
}

// The answer's link to the picture, given its full path.
export function withFullPath(said: string, path: string): string {
  const name = basename(path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // The answer is JSON: the path goes in as JSON writes it.
  const written = JSON.stringify(path).slice(1, -1);
  return said.replace(
    new RegExp(`\\]\\([^)"]*?${name}\\)`, "g"),
    () => `](${written})`,
  );
}

type Answer = {
  result?: { content?: object[]; isError?: boolean };
  error?: { message: string };
};

function noted(json: string, note: string): string {
  let answer: Answer;
  try {
    answer = JSON.parse(json) as Answer;
  } catch {
    return json;
  }
  const { result, error } = answer;
  if (result) {
    result.content = [{ type: "text", text: note }, ...(result.content ?? [])];
    result.isError = true;
  } else if (error) error.message = `${note} ${error.message}`;
  else return json;
  return JSON.stringify(answer);
}

// The answer with the note in it, as an error: sent as JSON, or as the
// events of a stream.
export function withNote(said: string, note: string): string {
  return /^data: /m.test(said)
    ? said.replace(
        /^data: (.*)$/gm,
        (_, json: string) => `data: ${noted(json, note)}`,
      )
    : noted(said, note);
}

// When the file was last written; nothing when there is none.
const writtenAt = (path: string) =>
  statSync(path, { throwIfNoEntry: false })?.mtimeMs;

// What the answer of a screenshot that was to be saved at the path says,
// once the browser is done: `before` is when a file there was written.
function checkedAnswer(said: string, path: string, before?: number): string {
  const full = withFullPath(said, path);
  const after = writtenAt(path);
  if (after === undefined)
    return withNote(full, `No picture was saved at ${path}: don't open it.`);
  if (after === before)
    return withNote(
      full,
      `No new picture was saved: the file at ${path} is from an earlier screenshot.`,
    );
  return full;
}

function named(body: Buffer, folders: Folders): Passing {
  let message: Message;
  try {
    message = JSON.parse(body.toString()) as Message;
  } catch {
    return { body };
  }
  const { method, params } = message;
  if (method !== "tools/call" || params?.name !== "browser_take_screenshot")
    return { body };
  const path = shotPath(params.arguments ?? {}, folders);
  mkdirSync(resolve(path, ".."), { recursive: true });
  params.arguments = { ...params.arguments, filename: path };
  const before = writtenAt(path);
  return {
    body: Buffer.from(JSON.stringify(message)),
    change: (said) => checkedAnswer(said, path, before),
  };
}

export async function shotsNamed(
  browser: { url: string; close: () => void },
  folders: Folders,
): Promise<{ url: string; close: () => void }> {
  const proxy = await mcpProxy(new URL(browser.url), (body) =>
    named(body, folders),
  );
  return {
    url: proxy.url,
    close: () => {
      proxy.close();
      browser.close();
    },
  };
}
