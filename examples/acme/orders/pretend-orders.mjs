// How Acme's Orders service starts on any computer (product.json's `start`):
// a pretend of the service that answers with the made-up world's everyday
// situation, so it needs no packages, no Docker and no database. `/health`
// answers at once, as the kit's backends do once their database answers, and
// `/api/<table>` gives the rows of a table of the world. The real service of
// a company starts with its kit's own command; this is the demo's.

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

const world = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "prototype-world", "everyday.json"),
    "utf8",
  ),
);

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

const server = createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  if (path === "/health") return send(response, 200, { status: "ok" });
  const table = /^\/api\/([a-z_]+)$/.exec(path)?.[1];
  const rows = table ? world.tables[table] : undefined;
  if (rows) return send(response, 200, rows);
  return send(response, 404, { error: "Not found" });
});
const stop = () => {
  server.close(() => process.exit(0));
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.listen(
  Number(process.env.PORT ?? 3000),
  process.env.HOST ?? "127.0.0.1",
);
