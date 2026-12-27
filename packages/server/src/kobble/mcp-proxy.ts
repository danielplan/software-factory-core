// A browser's MCP server reached through the factory: every message passed
// on and its answer back, so that the factory can read them, or change them.

import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";

// What happens to one message: the body passed on; `answered` reads the
// answer; `change` rewrites it (the answer is then sent once, whole).
export type Passing = {
  body: Buffer;
  answered?: (said: string) => void;
  change?: (said: string) => string;
  // Where it goes, and with which headers, when not as it came.
  to?: URL;
  headers?: Record<string, string>;
  // Given the answer's headers; says which of them the client gets instead.
  heard?: (headers: Headers) => Record<string, string>;
  // When the signal aborts, the wait ends and the client gets `instead`.
  signal?: AbortSignal;
  instead?: string;
  // The message was answered, or given up on.
  over?: () => void;
};

export type McpProxy = { url: string; close: () => void };

type On = (
  body: Buffer,
  headers: Record<string, string>,
) => Passing | Promise<Passing>;

// Headers the proxy sets itself (the body is passed on as it comes).
const OWN_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
]);

// A path the proxy answers itself, never passed on.
export type Own = {
  path: string;
  answer: (body: Buffer) => Promise<string>;
};

export async function mcpProxy(
  target: URL,
  on: On,
  own?: Own,
): Promise<McpProxy> {
  const server = createServer((request, response) => {
    void (own && request.url === own.path
      ? answerItself(own, request, response)
      : pass(target, on, request, response));
  });
  await new Promise<void>((done) => {
    server.listen({ port: 0, host: "127.0.0.1" }, done);
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${String(port)}${target.pathname}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

async function bodyOf(request: IncomingMessage): Promise<Buffer> {
  const pieces: Buffer[] = [];
  for await (const piece of request) pieces.push(piece as Buffer);
  return Buffer.concat(pieces);
}

async function answerItself(
  own: Own,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  try {
    response.end(await own.answer(await bodyOf(request)));
  } catch {
    response.writeHead(502);
    response.end();
  }
}

async function pass(
  target: URL,
  on: On,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  let passing: Passing | undefined;
  try {
    passing = await on(await bodyOf(request), headersOf(request));
    await passTo(target, passing, request, response);
  } catch {
    givenUp(passing, response);
  } finally {
    passing?.over?.();
  }
}

async function passTo(
  target: URL,
  passing: Passing,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const answer = await fetch(
    new URL(request.url ?? "/", passing.to ?? target),
    {
      method: request.method ?? "GET",
      headers: { ...headersOf(request), ...passing.headers },
      ...(passing.body.length > 0
        ? { body: new Uint8Array(passing.body) }
        : {}),
      ...(passing.signal ? { signal: passing.signal } : {}),
    },
  );
  const headers = {
    ...responseHeaders(answer),
    ...passing.heard?.(answer.headers),
  };
  if (passing.change) {
    const said = passing.change(await answer.text());
    response.writeHead(answer.status, headers);
    response.end(said);
    return;
  }
  response.writeHead(answer.status, headers);
  const said = await passOn(answer, response, !!passing.answered);
  response.end();
  passing.answered?.(said);
}

// A message that got no answer: the words for it when it was given up on
// (as one more event when a stream had already begun), else an error.
function givenUp(passing: Passing | undefined, response: ServerResponse): void {
  const instead = passing?.signal?.aborted ? passing.instead : undefined;
  if (instead === undefined) {
    if (!response.headersSent) response.writeHead(502);
    response.end();
  } else if (response.headersSent)
    response.end(`\n\nevent: message\ndata: ${instead}\n\n`);
  else {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(instead);
  }
}

// The answer passed on piece by piece as it comes (a stream stays open),
// and kept when it is to be read.
async function passOn(
  answer: Response,
  response: ServerResponse,
  keep: boolean,
): Promise<string> {
  const said: Buffer[] = [];
  if (!answer.body) return "";
  for await (const chunk of answer.body) {
    const piece = Buffer.from(chunk);
    if (keep) said.push(piece);
    response.write(piece);
  }
  return Buffer.concat(said).toString();
}

function headersOf(request: IncomingMessage): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(request.headers))
    if (!OWN_HEADERS.has(name) && value !== undefined)
      headers[name] = Array.isArray(value) ? value.join(", ") : value;
  return headers;
}

function responseHeaders(answer: Response): Record<string, string> {
  const headers: Record<string, string> = {};
  answer.headers.forEach((value, name) => {
    if (!OWN_HEADERS.has(name)) headers[name] = value;
  });
  return headers;
}
