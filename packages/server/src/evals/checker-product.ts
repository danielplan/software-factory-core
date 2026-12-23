import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export type CheckerVariant =
  | "empty"
  | "content"
  | "navigation"
  | "reset"
  | "persist"
  // The work queue with its task, and a setting that stays.
  | "recheck";

export const ROW = "Pack morning orders";
export const SETTING = "Compact lists";
const WORK = "Work queue";

export async function checkerProduct(variant: CheckerVariant) {
  const visits: string[] = [];
  const server = createServer((request, response) => {
    if (request.url === "/changed" && request.method === "POST") {
      visits.push("enabled");
      response.writeHead(204).end();
    } else if (request.url === "/" && variant === "navigation") {
      visits.push("unreachable");
      request.socket.destroy();
    } else if (request.url === "/") {
      visits.push("page");
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(page(variant));
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    url: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/`,
    visits,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}

function page(variant: CheckerVariant): string {
  return document(main(variant));
}

function main(variant: CheckerVariant): string {
  if (variant === "reset") return settings(false);
  if (variant === "persist") return settings(true);
  if (variant === "recheck") return queue(true) + settings(true);
  return queue(variant === "content");
}

function queue(filled: boolean): string {
  const row = filled ? `<li>${ROW}</li>` : "";
  return `<section aria-labelledby="queue"><h2 id="queue">${WORK}</h2>
        <ul>${row}</ul></section>`;
}

function document(body: string): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8">
    <title>Dispatch desk</title><main><h1>Dispatch desk</h1>${body}</main></html>`;
}

function settings(persist: boolean): string {
  return `<label><input id="compact" type="checkbox"> ${SETTING}</label>
    <script>
      const input = document.getElementById("compact");
      input.checked = ${String(persist)} && localStorage.getItem("compact") === "on";
      input.addEventListener("change", () => {
        if (${String(persist)}) localStorage.setItem("compact", input.checked ? "on" : "off");
        if (input.checked) void fetch("/changed", {method:"POST", keepalive:true});
      });
    </script>`;
}
