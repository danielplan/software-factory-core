// The door the phone comes in by. Expo Go opens an app only when the program
// that serves it says the same Expo account is signed in there. A trial
// copy's Expo never says so (it runs offline, outside/closed-copy.ts), so the
// code leads here: the copy's Expo is asked for the app's description, the
// account's name is added, and the phone goes on to the copy itself for
// everything the description names. Nothing else comes in: Expo keeps some
// addresses for this computer, and the door asks as this computer.

import { readFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  request,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

// Who is signed in to Expo on this computer (`npx expo login` keeps it);
// none when nobody is.
export function expoUser(home = homedir()): string | null {
  try {
    const state = JSON.parse(
      readFileSync(join(home, ".expo", "state.json"), "utf8"),
    ) as { auth?: { username?: unknown } };
    const name = state.auth?.username;
    return typeof name === "string" && name !== "" ? name : null;
  } catch {
    return null;
  }
}

export type Door = { port: number; close: () => Promise<void> };

// `port`: the copy's Expo; `host`: this computer's address on the network.
export async function openDoor(to: {
  port: number;
  host: string;
  user: string;
}): Promise<Door> {
  const server = createServer((asked, response) => {
    pass(to, asked, response);
  });
  await new Promise<void>((up, failed) => {
    server.once("error", failed);
    server.listen(0, up);
  });
  return {
    port: (server.address() as AddressInfo).port,
    close: () =>
      new Promise((done) => {
        server.close(() => {
          done();
        });
        server.closeAllConnections();
      }),
  };
}

function pass(
  to: { port: number; host: string; user: string },
  asked: IncomingMessage,
  response: ServerResponse,
): void {
  // Expo Go asks at the code's address, or at a page of the app under it.
  const path = new URL(asked.url ?? "/", "http://door").pathname;
  if (asked.method !== "GET" || !/^\/($|--\/)/.test(path)) {
    response.writeHead(404);
    response.end();
    return;
  }
  const headers = {
    ...asked.headers,
    // So the description names the copy's Expo at its network address.
    host: `${to.host}:${String(to.port)}`,
    // As one piece of JSON, which can be added to; unsigned, so it holds.
    accept: "application/expo+json,application/json",
    "accept-encoding": "identity",
  };
  Reflect.deleteProperty(headers, "expo-expect-signature");
  const on = request(
    { host: "127.0.0.1", port: to.port, path: "/", headers },
    (answer) => {
      let text = "";
      answer.setEncoding("utf8");
      answer.on("data", (more: string) => (text += more));
      answer.on("end", () => {
        const told = withUser(text, to.user);
        const sent = { ...answer.headers };
        if (told !== text) delete sent["expo-signature"];
        delete sent["content-length"];
        delete sent["transfer-encoding"];
        response.writeHead(answer.statusCode ?? 502, sent);
        response.end(told);
      });
    },
  );
  on.on("error", () => {
    response.writeHead(502);
    response.end();
  });
  on.end();
}

// The app's description with the account's name; anything else as it is.
function withUser(text: string, user: string): string {
  try {
    const said = JSON.parse(text) as {
      extra?: { expoGo?: Record<string, unknown> };
    };
    if (!said.extra?.expoGo) return text;
    said.extra.expoGo["username"] = user;
    return JSON.stringify(said);
  } catch {
    return text;
  }
}
