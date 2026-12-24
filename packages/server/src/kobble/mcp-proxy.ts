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
};

export type McpProxy = { url: string; close: () => void };

// Headers the proxy sets itself (the body is passed on as it comes).
const OWN_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
]);

export async function mcpProxy(
  target: URL,
  on: (body: Buffer) => Passing,
): Promise<McpProxy> {
  const server = createServer((request, response) => {
    void pass(target, on, request, response);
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

async function pass(
  target: URL,
  on: (body: Buffer) => Passing,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  try {
    const pieces: Buffer[] = [];
    for await (const piece of request) pieces.push(piece as Buffer);
    const passing = on(Buffer.concat(pieces));
    const answer = await fetch(new URL(request.url ?? "/", target), {
      method: request.method ?? "GET",
      headers: headersOf(request),
      ...(passing.body.length > 0
        ? { body: new Uint8Array(passing.body) }
        : {}),
    });
    response.writeHead(answer.status, responseHeaders(answer));
    if (passing.change) response.end(passing.change(await answer.text()));
    else {
      const said = await passOn(answer, response, !!passing.answered);
      response.end();
      passing.answered?.(said);
    }
  } catch {
    if (!response.headersSent) response.writeHead(502);
    response.end();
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
