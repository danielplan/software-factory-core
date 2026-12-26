// The small server between a prototype's app and its backend: a request a
// mock file knows is answered by it, everything else passes on to the real
// backend. It sits there so requests the app makes on its own server are
// seen too. What the mocks remember is kept in one file beside the copy,
// outside git.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";

import { loadMocks, type Mock, signatureOf } from "./files.ts";
import { parsed, passOn, passOnUpgrade, realAnswer, send } from "./pass-on.ts";

type Options = {
  folder: string;
  // Where what the mocks remember is kept.
  memory: string;
  // Where the real backend runs, once it said.
  backend: () => string | null;
  // Addresses of this computer on the network, whose pages may call it.
  hosts?: string[];
};

export function mockServer(options: Options): Server {
  const mocks = reading(options.folder);
  // Mocks answer one at a time, so none overwrites what another remembered.
  let queue: Promise<unknown> = Promise.resolve();
  const server = createServer((request, response) => {
    void (async () => {
      if (preflight(options, request, response)) return;
      const found = match(await mocks(), request);
      if (!found) {
        passOn(options.backend(), request, response);
        return;
      }
      queue = queue.then(() => answer(options, found, request, response));
    })();
  });
  server.on("upgrade", (request, socket, head) => {
    passOnUpgrade(options.backend(), request, socket, head);
  });
  return server;
}

// The mocks, read again when their files changed.
function reading(folder: string): () => Promise<Mock[]> {
  let signature = "";
  let mocks: Promise<Mock[]> = Promise.resolve([]);
  return () => {
    const now = signatureOf(folder);
    if (now !== signature) {
      signature = now;
      mocks = loadMocks(folder);
    }
    return mocks;
  };
}

// A page of another address on this computer (an Expo app in the browser)
// may call it; answers the browser's asking before it does.
function preflight(
  options: Options,
  request: IncomingMessage,
  response: ServerResponse,
): boolean {
  const origin = request.headers.origin;
  const here = ["localhost", "127.0.0.1", ...(options.hosts ?? [])];
  if (!origin || !URL.canParse(origin)) return false;
  if (!here.includes(new URL(origin).hostname)) return false;
  response.setHeader("access-control-allow-origin", origin);
  response.setHeader("access-control-allow-credentials", "true");
  const method = request.headers["access-control-request-method"];
  if (request.method !== "OPTIONS" || !method) return false;
  response.setHeader("access-control-allow-methods", method);
  const headers = request.headers["access-control-request-headers"];
  if (headers) response.setHeader("access-control-allow-headers", headers);
  response.writeHead(204).end();
  return true;
}

type Found = { mock: Mock; params: Record<string, string> };

// The mock that answers this request: its method, and its path, where `:id`
// stands for any one part. A mock without `answer` leaves the request alone.
function match(mocks: Mock[], request: IncomingMessage): Found | null {
  const parts = new URL(request.url ?? "/", "https://app").pathname.split("/");
  for (const mock of mocks) {
    if (!mock.answer || !mock.path || mock.method !== request.method) continue;
    const wanted = mock.path.split("/");
    if (wanted.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const fits = wanted.every((part, at) => {
      const given = parts[at] ?? "";
      if (!part.startsWith(":")) return part === given;
      params[part.slice(1)] = decodeURIComponent(given);
      return given !== "";
    });
    if (fits) return { mock, params };
  }
  return null;
}

function remembered(file: string): Record<string, unknown> {
  try {
    if (!existsSync(file)) return {};
    const kept: unknown = JSON.parse(readFileSync(file, "utf8"));
    return typeof kept === "object" && kept
      ? (kept as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

async function bodyOf(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

async function answer(
  options: Options,
  { mock, params }: Found,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  try {
    const raw = await bodyOf(request);
    const memory = remembered(options.memory);
    const before = JSON.stringify(memory);
    const url = new URL(request.url ?? "/", "https://app");
    const made = await mock.answer?.({
      params,
      query: Object.fromEntries(url.searchParams),
      body: parsed(raw.toString("utf8")),
      headers: request.headers,
      memory,
      real: () => realAnswer(options.backend(), request, raw),
    });
    if (JSON.stringify(memory) !== before)
      writeFileSync(options.memory, `${JSON.stringify(memory)}\n`);
    send(response, made?.status ?? 200, made?.body);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    send(response, 500, {
      error: "mock_failed",
      message: `The mock “${mock.name}” failed: ${why}`,
    });
  }
}
