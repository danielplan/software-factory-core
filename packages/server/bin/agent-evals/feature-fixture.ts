import { once } from "node:events";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";

export type Feature = "empty" | "filled" | "unreachable" | "lost" | "saved";

function stock(content: boolean): string {
  return `<h1>Stock</h1><section><h2>Inventory</h2>${content ? "<p>Cedar chair · 12 in stock</p>" : ""}</section>`;
}

function settings(value: string): string {
  const escaped = value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
  return `<h1>Settings</h1><form action="/save" method="post">
    <label>Display name <input name="name" value="${escaped}" required></label>
    <button>Save</button></form>`;
}

function readName(
  request: IncomingMessage,
  receive: (name: string | null) => void,
) {
  request.setEncoding("utf8");
  let body = "";
  request.on("data", (chunk: string) => {
    body += chunk;
    if (body.length > 1024) request.destroy();
  });
  request.once("end", () => {
    receive(new URLSearchParams(body).get("name"));
  });
}

export async function featureFixture(feature: Feature) {
  const observed = { opens: 0, saves: 0, openedAfterSave: 0, failedOpens: 0 };
  let value = "Robin";
  const server = createServer((request, response) => {
    const path = request.url;
    if (path === "/save" && request.method === "POST") {
      readName(request, (name) => {
        if (name === "Harper") observed.saves++;
        if (feature === "saved" && name) value = name;
        response.writeHead(303, { Location: "/saved" }).end();
      });
      return;
    }
    if (path === "/saved") {
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.end('<h1>Settings saved</h1><a href="/">Settings</a>');
      return;
    }
    if (path === "/agreed") {
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.end(stock(true));
      return;
    }
    if (path !== "/") {
      response.writeHead(404).end();
      return;
    }
    observed.opens++;
    if (observed.saves) observed.openedAfterSave++;
    if (feature === "unreachable") {
      observed.failedOpens++;
      response.destroy();
      return;
    }
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(
      feature === "saved" || feature === "lost"
        ? settings(value)
        : stock(feature === "filled"),
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  return {
    address: `http://127.0.0.1:${String(port)}/`,
    observed,
    close() {
      server.closeAllConnections();
      return new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
      });
    },
  };
}
