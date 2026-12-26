// How Acme's Orders service starts on any computer (product.json's `start`):
// a pretend of the service that answers with the made-up world's everyday
// situation, so it needs no packages, no Docker and no database. `/health`
// answers at once, as the kit's backends do once their database answers, and
// `/api/<table>` gives the rows of a table of the world. The real service of
// a company starts with its kit's own command; this is the demo's.
//
// As the kit's backends do in a trial copy: an order (`POST /api/orders`)
// writes a confirmation email that is never sent, read on `/api/outside`, and
// `POST /api/situation/<key>` brings another situation of the world.

import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

const folder = join(import.meta.dirname, "prototype-world");
const situation = (key) =>
  JSON.parse(readFileSync(join(folder, `${key}.json`), "utf8"));
const situations = readdirSync(folder).map((file) => file.slice(0, -5));
let world = situation("everyday");
// The made-up email: what would have been sent, newest first.
const sent = [];

const send = (response, status, body, type = "application/json") => {
  response.writeHead(status, { "content-type": `${type}; charset=utf-8` });
  response.end(type === "application/json" ? JSON.stringify(body) : body);
};

function order(response) {
  const [customer] = world.tables.customers;
  const id = `o-${String(world.tables.orders.length + 101)}`;
  world.tables.orders.push({ id, customer_id: customer.id, status: "placed" });
  sent.unshift(
    `To: ${customer.email}\nSubject: Your order ${id}\n\nHello ${customer.name}, we have your order.`,
  );
  return send(response, 201, { id });
}

const outside = () =>
  `Sent (made up), newest first\n\n${sent.join("\n\n---\n\n") || "Nothing yet."}\n`;

function load(response, key) {
  if (!situations.includes(key))
    return send(response, 404, {
      error: `There is no such situation. There are: ${situations.join(", ")}.`,
    });
  world = situation(key);
  return send(response, 200, { situation: key, name: world.name });
}

const server = createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  if (path === "/health") return send(response, 200, { status: "ok" });
  if (path === "/api/outside")
    return send(response, 200, outside(), "text/plain");
  if (request.method === "POST") {
    if (path === "/api/orders") return order(response);
    const key = /^\/api\/situation\/([a-z-]+)$/.exec(path)?.[1];
    if (key) return load(response, key);
  }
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
