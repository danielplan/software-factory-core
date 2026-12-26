// The only way out of a simulator: the emulator sends everything it opens
// through this proxy, which lets through the copy's own ports on this
// computer and refuses the rest, so the app reaches only its trial copy
// (decision 0993).

import { createServer, request as ask } from "node:http";
import { connect, type AddressInfo } from "node:net";
import { networkInterfaces } from "node:os";

// The addresses that are this computer. The emulator turns its own name for
// it (the host alias) into 127.0.0.1 before it asks.
function isThisComputer(host: string): boolean {
  const name = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (["localhost", "::1"].includes(name)) return true;
  if (name.startsWith("127.")) return true;
  return Object.values(networkInterfaces())
    .flat()
    .some((one) => one?.address.toLowerCase() === name);
}

export function letThrough(
  host: string,
  port: number,
  ports: ReadonlySet<number>,
): boolean {
  return ports.has(port) && isThisComputer(host);
}

export type Door = { port: number; close: () => void };

export async function openOutDoor(ports: ReadonlySet<number>): Promise<Door> {
  const server = createServer((incoming, response) => {
    const to = URL.parse(incoming.url ?? "");
    const port = Number(to?.port || 80);
    if (!to || !letThrough(to.hostname, port, ports)) {
      response.writeHead(403).end();
      return;
    }
    const onward = ask(
      {
        host: "127.0.0.1",
        port,
        method: incoming.method,
        path: `${to.pathname}${to.search}`,
        headers: incoming.headers,
      },
      (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.headers);
        answer.pipe(response);
      },
    );
    onward.on("error", () => response.destroy());
    incoming.pipe(onward);
  });
  server.on("connect", (incoming, socket, head) => {
    socket.on("error", () => socket.destroy());
    const to = URL.parse(`http://${incoming.url ?? ""}`);
    const port = Number(to?.port || 80);
    if (!to || !letThrough(to.hostname, port, ports)) {
      socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    const onward = connect(port, "127.0.0.1", () => {
      socket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      onward.write(head);
      onward.pipe(socket);
      socket.pipe(onward);
    });
    onward.on("error", () => socket.destroy());
    socket.on("close", () => onward.destroy());
  });
  await new Promise<void>((done, fail) => {
    server.once("error", fail);
    server.listen(0, "127.0.0.1", done);
  });
  return {
    port: (server.address() as AddressInfo).port,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
