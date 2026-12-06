// Where a prototype on a phone asks the factory which variant to show
// (phone-links.ts): the phone is another device on the network, let in by
// its link code alone, which reaches nothing but this. The prototype's app
// may run in the phone's browser on another address, so any page may ask;
// it sends its words as plain text, which needs no question first.
//
// GET  …/phone/<code>?turn=<n>&phone=<id>&name=<name>
//      { variant, turn }: at once when the board changed it since <turn>,
//      otherwise when it changes or after a while (ask again).
// POST …/phone/<code>/opened  { variant, phone, name }
//      The phone opened on that variant (it scanned that variant's code).

import type { IncomingMessage, ServerResponse } from "node:http";

import { readBody, send } from "../../http.ts";
import type { Answer } from "../../plugs/extension.ts";
import type { PhoneLinks } from "./phone-links.ts";

const ASK = /^\/api\/kobble\/explorations\/phone\/([\w-]{8,64})$/;
const OPENED = /^\/api\/kobble\/explorations\/phone\/([\w-]{8,64})\/opened$/;

export function phoneAnswer(phones: () => PhoneLinks): Answer {
  return {
    devices: true,
    matches: (incoming, url) =>
      (incoming.method === "GET" && ASK.test(url.pathname)) ||
      (incoming.method === "POST" && OPENED.test(url.pathname)),
    answer: async (incoming, response, url) => {
      response.setHeader("access-control-allow-origin", "*");
      const links = phones();
      const code =
        (ASK.exec(url.pathname) ?? OPENED.exec(url.pathname))?.[1] ?? "";
      if (!links.knows(code)) {
        send(response, 404, { error: "This phone link has ended." });
        return;
      }
      if (incoming.method === "POST") {
        await opened(incoming, response, links, code);
        return;
      }
      const asked = (name: string) => url.searchParams.get(name) ?? "";
      const turn = Number(asked("turn") || "-1");
      const answer = await links.ask(
        code,
        Number.isFinite(turn) ? turn : -1,
        short(asked("phone")) || "phone",
        short(asked("name")),
      );
      send(response, 200, answer);
    },
  };
}

async function opened(
  incoming: IncomingMessage,
  response: ServerResponse,
  links: PhoneLinks,
  code: string,
): Promise<void> {
  const body = (await readBody(incoming).catch(() => ({}))) as Record<
    string,
    unknown
  >;
  const word = (name: string) =>
    typeof body[name] === "string" ? short(body[name]) : "";
  links.opened(code, word("variant"), word("phone") || "phone", word("name"));
  send(response, 200, {});
}

// What a phone says, kept short.
function short(text: string): string {
  return text.trim().slice(0, 60);
}
