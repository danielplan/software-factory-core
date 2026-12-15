// Passes a request on to one project's factory, which answers on a port of
// its own, and gives its answer back as it comes (an event stream too).

import { type IncomingMessage, request, type ServerResponse } from "node:http";

import { send } from "../../http.ts";

// What names the project in a request: its id, in the address or in this
// header (a page's stream and pictures cannot send a header).
export const PROJECT_PARAM = "project";
export const PROJECT_HEADER = "x-kobble-project";

export function projectAsked(
  incoming: IncomingMessage,
  url: URL,
): string | null {
  const header = incoming.headers[PROJECT_HEADER];
  return (
    url.searchParams.get(PROJECT_PARAM) ??
    (typeof header === "string" ? header : null)
  );
}

export function passOn(
  incoming: IncomingMessage,
  response: ServerResponse,
  port: number,
  url: URL,
): void {
  const search = new URLSearchParams(url.searchParams);
  search.delete(PROJECT_PARAM);
  const query = search.size > 0 ? `?${search.toString()}` : "";
  const headers = {
    ...Object.fromEntries(
      Object.entries(incoming.headers).filter(
        ([name]) => name !== PROJECT_HEADER,
      ),
    ),
    host: `127.0.0.1:${String(port)}`,
  };
  const upstream = request(
    {
      host: "127.0.0.1",
      port,
      method: incoming.method ?? "GET",
      path: `${url.pathname}${query}`,
      headers,
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  upstream.on("error", () => {
    if (response.headersSent) response.end();
    else
      send(response, 502, {
        error: "This project's factory does not answer. Start it again.",
      });
  });
  // A page that leaves ends its stream with the factory's.
  response.on("close", () => {
    upstream.destroy();
  });
  incoming.pipe(upstream);
}
