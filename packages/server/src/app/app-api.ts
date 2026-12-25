// The factory's API for another program on this computer (an app that
// works beside the factory): it puts a card on the board, reports a
// signal, reads cards and signals, and hears what happens to them as a
// stream. The page's buttons need its own header (server.ts); this API
// needs the factory's app token instead, which the factory makes once and
// keeps in its folder's settings/, which git never sees. It answers only
// this computer, and only what the plugs and the `tasks` slot offer.

import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";

import {
  FACTORY_FOLDER,
  type KobbleSignal,
  SIGNAL_SOURCES,
  SIGNAL_TYPES,
} from "@software-factory/core";

import type { CardView, StuckView, WorkView } from "../api.ts";
import { carriesToken } from "../app-token.ts";
import type { Cards } from "../cards/cards.ts";
import { z } from "zod";

import { readBody, send } from "../http.ts";
import type { Plugs } from "../plugs/index.ts";
import type { SignalsPlug } from "../plugs/signals.ts";
import type { WorkPlug } from "../plugs/work.ts";
import { Refused } from "../refused.ts";
import { AppEvents, workingNumbers } from "./app-events.ts";

export const APP_API = "/api/app/";

// What the API reaches: the board's work (Factory), the signals (Signals),
// the board's cards (the `tasks` slot), and the page told what changed.
export type AppReach = {
  factory: () => string;
  work: () => WorkPlug | null;
  signals: () => SignalsPlug | null;
  cards: () => Cards;
  changed: (what: string) => void;
  events: AppEvents;
};

// What the API reaches in a factory: the assembly's plugs, the board's
// cards and the page told what changed (assemble.ts), with its own stream.
export function appReachOf(
  project: string,
  app: {
    plug: <N extends "work" | "signals">(name: N) => Plugs[N] | null;
    cards: () => Cards;
    changed: (what: string) => void;
  },
): AppReach {
  return {
    factory: () => join(project, FACTORY_FOLDER),
    work: () => app.plug("work"),
    signals: () => app.plug("signals"),
    cards: app.cards,
    changed: app.changed,
    events: new AppEvents(() => ({
      work: app.plug("work")?.view() ?? null,
      signals: app.plug("signals")?.all() ?? [],
    })),
  };
}

// A card as the API shows it: the board's card, and whether the builder is
// at work on it now.
export type AppCard = CardView & { working: boolean };

// One card read alone also says, when the builder got stuck on it, what it
// asks the owner (StuckView) as its question, so a program can put it to
// them.
export type AppCardAlone = AppCard & { question: StuckView | null };

function workOrRefuse(reach: AppReach): WorkView {
  const view = reach.work()?.view() ?? null;
  if (!view)
    throw new Refused(
      "There is no board to read: the Factory is off or no board is connected.",
    );
  return view;
}

function signalsOrRefuse(reach: AppReach): SignalsPlug {
  const plug = reach.signals();
  if (!plug) throw new Refused("Signals is off in this factory.");
  return plug;
}

function cardsOf(view: WorkView): AppCard[] {
  const working = workingNumbers(view);
  return view.cards.map((card) => ({
    ...card,
    working: working.has(card.number),
  }));
}

// The routes, by method and path ("<id>" stands for the last part).
type AppRoute = (reach: AppReach, body: unknown, id: string) => unknown;

const ROUTES: Record<string, AppRoute | undefined> = {
  "GET cards": (reach) => {
    const view = workOrRefuse(reach);
    return { cards: cardsOf(view), read: view.read, problem: view.problem };
  },
  "GET cards/<id>": (reach, _body, id): AppCardAlone => {
    const view = workOrRefuse(reach);
    const card = cardsOf(view).find((one) => String(one.number) === id);
    if (!card) throw new NotFound(`There is no card #${id} on the board.`);
    const question =
      view.stuck?.find((one) => one.number === card.number) ?? null;
    return { ...card, question };
  },
  // The owner's answer on a card the builder got stuck on, handed back to
  // the builder as the Factory page's answer is.
  "POST cards/<id>/answer": async (reach, body, id) => {
    const work = reach.work();
    if (!work)
      throw new Refused(
        "There is no board to answer on: the Factory is off or no board is connected.",
      );
    const number = Number(id);
    if (!work.view()?.stuck?.some((one) => one.number === number))
      throw new Refused(`The builder is not stuck on card #${id}.`);
    const said = field(body, "text");
    if (typeof said !== "string" || said.trim() === "")
      throw new Asked("Send { text }: the owner's answer.");
    await work.answer(number, said.trim());
    return { answered: number };
  },
  "POST cards": async (reach, body) => {
    const asked = newCardOf(body);
    const cards = reach.cards();
    if (asked.labels.length > 0 && !cards.addLabels)
      throw new Refused(
        "This board can't carry labels, so the card was not made: ask again without labels.",
      );
    // With labels, the card is made in Backlog, labelled, and only then
    // moved to To do: the builder never takes it up without its labels
    // (a build line, say).
    const labelled = asked.labels.length > 0;
    const card = await cards.create(
      asked.title,
      asked.text,
      labelled ? "backlog" : asked.stage,
    );
    if (labelled) {
      await cards.addLabels?.(card.number, asked.labels);
      if (asked.stage !== "backlog") await cards.move(card.number, asked.stage);
    }
    reach.work()?.refresh();
    return {
      number: card.number,
      title: card.title,
      url: card.url,
      stage: asked.stage,
      labels: [...new Set([...card.labels, ...asked.labels])],
    };
  },
  "GET signals": (reach) => ({ signals: signalsOrRefuse(reach).all() }),
  "GET signals/<id>": (reach, _body, id) => {
    const signal = signalsOrRefuse(reach).get(id);
    if (!signal) throw new NotFound(`There is no signal ${id}.`);
    return signal;
  },
  "POST signals": (reach, body) => {
    const plug = signalsOrRefuse(reach);
    const [kept] = plug.report([newSignalOf(body)]);
    reach.changed("signals");
    return kept;
  },
};

class NotFound extends Error {}

// Whether the request may go on: from this computer, with the token; when
// not, it has been answered.
function admitted(
  incoming: IncomingMessage,
  response: ServerResponse,
  reach: AppReach,
  fromThisComputer: boolean,
): boolean {
  if (!fromThisComputer) {
    send(response, 403, { error: "Only programs on this computer may." });
    return false;
  }
  if (carriesToken(incoming, reach.factory())) return true;
  send(response, 401, {
    error:
      "Send the factory's app token as Authorization: Bearer <token> (software-factory app-token).",
  });
  return false;
}

// The route for a method and the path after /api/app/, and its id.
function routeOf(
  method: string,
  path: string,
): { route: AppRoute; id: string } | null {
  const [area = "", id = "", ...more] = path.split("/");
  const withId = path.includes("/") ? "/<id>" : "";
  const rest = more.length > 0 ? "/" + more.join("/") : "";
  const key = `${method} ${area}${withId}${rest}`;
  const route = ROUTES[key];
  return route ? { route, id: decodeURIComponent(id) } : null;
}

// Answers a request to the API, after checking it comes from this computer
// with the token.
export async function answerAppApi(
  incoming: IncomingMessage,
  response: ServerResponse,
  url: URL,
  reach: AppReach,
  fromThisComputer: boolean,
): Promise<void> {
  if (!admitted(incoming, response, reach, fromThisComputer)) return;
  const path = url.pathname.slice(APP_API.length);
  const method = incoming.method ?? "GET";
  if (method === "GET" && path === "events") {
    reach.events.watch(response);
    return;
  }
  const found = routeOf(method, path);
  if (!found) {
    send(response, 404, { error: "There is nothing here." });
    return;
  }
  try {
    const body = method === "POST" ? await readBody(incoming) : null;
    send(response, 200, (await found.route(reach, body, found.id)) ?? {});
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    send(response, statusOf(error), { error: message });
  }
}

function statusOf(error: unknown): number {
  if (error instanceof NotFound) return 404;
  if (error instanceof Asked) return 400;
  return error instanceof Refused ? 409 : 500;
}

// A request whose body says too little or something unknown.
class Asked extends Error {}

function field(body: unknown, name: string): unknown {
  return typeof body === "object" && body !== null
    ? (body as Record<string, unknown>)[name]
    : undefined;
}

function wordOf(body: unknown, name: string, needed: boolean): string | null {
  const value = field(body, name);
  if (value === undefined || value === null) {
    if (needed) throw new Asked(`Say ${name}.`);
    return null;
  }
  if (typeof value !== "string" || (needed && value.trim() === ""))
    throw new Asked(`${name} is text.`);
  return value.trim();
}

function oneOf<T extends string>(
  value: string | null,
  name: string,
  allowed: readonly T[],
): T | null {
  if (value === null) return null;
  if (!(allowed as readonly string[]).includes(value))
    throw new Asked(`${name} is one of: ${allowed.join(", ")}.`);
  return value as T;
}

// A new card: in Backlog, or in To do when the program gives the go-ahead.
const CARD_STAGES = ["backlog", "todo"] as const;

function newCardOf(body: unknown) {
  return {
    title: wordOf(body, "title", true) ?? "",
    text: wordOf(body, "body", false) ?? "",
    stage:
      oneOf(wordOf(body, "stage", false), "stage", CARD_STAGES) ?? "backlog",
    labels: labelsOf(body),
  };
}

// The labels a program asks a new card to carry: short, trimmed, each once.
const LABELS = z
  .array(z.string().trim().min(1).max(50))
  .max(20)
  .transform((labels) => [...new Set(labels)]);

function labelsOf(body: unknown): string[] {
  const value = field(body, "labels");
  if (value === undefined || value === null) return [];
  const parsed = LABELS.safeParse(value);
  if (!parsed.success)
    throw new Asked(
      "labels is a list of up to 20 texts, each 1 to 50 characters.",
    );
  return parsed.data;
}

// A program reports what its users said (app), what it ran into while it
// was used (usage), or a failure (errors); never a test's or the feedback
// board's.
const APP_SOURCES = SIGNAL_SOURCES.filter((one) =>
  ["app", "usage", "errors"].includes(one),
);

// The version the program says it was seen on, when it says one.
function versionOf(body: unknown): { version?: string } {
  const version = wordOf(body, "version", false);
  return version ? { version: version.slice(0, 40) } : {};
}

function newSignalOf(body: unknown): Omit<KobbleSignal, "id" | "already"> {
  const type = oneOf(wordOf(body, "type", true), "type", SIGNAL_TYPES);
  return {
    type: type ?? "request",
    source:
      oneOf(wordOf(body, "source", false), "source", APP_SOURCES) ?? "usage",
    sourceId: wordOf(body, "sourceId", false),
    ...versionOf(body),
    customer: wordOf(body, "customer", false),
    persona: null,
    at: new Date().toISOString(),
    text: wordOf(body, "text", true) ?? "",
    status: "new",
    to: null,
  };
}
