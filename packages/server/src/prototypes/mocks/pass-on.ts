// What a mock does not answer goes on to the real backend as it came. A
// backend that does not run says so: nothing is quietly mocked.

import {
  type IncomingMessage,
  request as httpRequest,
  type ServerResponse,
} from "node:http";
import { request as httpsRequest } from "node:https";
import { connect } from "node:net";
import type { Duplex } from "node:stream";

export const NOT_RUNNING = {
  status: 502,
  body: {
    error: "backend_not_running",
    message: "The backend isn't running.",
  },
};

export function send(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  const text = typeof body === "string" ? body : JSON.stringify(body ?? null);
  response.statusCode = status;
  response.setHeader(
    "content-type",
    typeof body === "string"
      ? "text/plain; charset=utf-8"
      : "application/json; charset=utf-8",
  );
  response.end(text);
}

const open = (url: URL) =>
  url.protocol === "https:" ? httpsRequest : httpRequest;

// The request passed on with its body (read already, when a mock asked for
// it first), and the answer back as it comes.
export function passOn(
  backend: string | null,
  request: IncomingMessage,
  response: ServerResponse,
): void {
  if (!backend) {
    send(response, NOT_RUNNING.status, NOT_RUNNING.body);
    return;
  }
  const url = new URL(request.url ?? "/", backend);
  const out = open(url)(
    url,
    {
      method: request.method,
      headers: { ...request.headers, host: url.host },
    },
    (answer) => {
      for (const [name, value] of Object.entries(answer.headers))
        if (value !== undefined && !name.startsWith("access-control-"))
          response.setHeader(name, value);
      response.writeHead(answer.statusCode ?? 502);
      answer.pipe(response);
    },
  );
  out.on("error", () => {
    if (response.headersSent) response.destroy();
    else send(response, NOT_RUNNING.status, NOT_RUNNING.body);
  });
  request.pipe(out);
}

// A websocket (live updates) goes on too.
export function passOnUpgrade(
  backend: string | null,
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer,
): void {
  if (!backend) {
    socket.destroy();
    return;
  }
  const url = new URL(backend);
  const out = connect(Number(url.port || 80), url.hostname, () => {
    const headers = Object.entries({ ...request.headers, host: url.host })
      .map(([name, value]) => `${name}: ${[value].flat().join(", ")}`)
      .join("\r\n");
    out.write(
      `${request.method ?? "GET"} ${request.url ?? "/"} HTTP/1.1\r\n${headers}\r\n\r\n`,
    );
    out.write(head);
    socket.pipe(out).pipe(socket);
  });
  out.on("error", () => socket.destroy());
  socket.on("error", () => out.destroy());
}

// The real backend's answer to a request a mock holds, for it to add to.
export async function realAnswer(
  backend: string | null,
  request: IncomingMessage,
  body: Buffer,
): Promise<{ status: number; body: unknown }> {
  if (!backend) return NOT_RUNNING;
  const url = new URL(request.url ?? "/", backend);
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers))
    if (
      value !== undefined &&
      !["host", "content-length", "connection", "accept-encoding"].includes(
        name,
      )
    )
      headers.set(name, [value].flat().join(", "));
  try {
    const answer = await fetch(url, {
      method: request.method ?? "GET",
      headers,
      redirect: "manual",
      ...(body.length > 0 ? { body: new Uint8Array(body) } : {}),
    });
    return { status: answer.status, body: parsed(await answer.text()) };
  } catch {
    return NOT_RUNNING;
  }
}

export function parsed(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text === "" ? undefined : text;
  }
}
