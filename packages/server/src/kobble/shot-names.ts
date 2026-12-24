// Where a screenshot goes, and what the answer says of it. Playwright's MCP
// saves a short name in the folder it runs in (the copy's top folder) and an
// unnamed picture in its output folder, and names both by a path from there;
// an agent then looks for them in the run's folder and does not find them.
// So a short name is put in the run's folder, and every answer says the
// picture's full path.

import { mkdirSync } from "node:fs";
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
  return {
    body: Buffer.from(JSON.stringify(message)),
    change: (said) => withFullPath(said, path),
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
