// software-factory kobble …: the running factory used from a chat outside
// it, by the owner's own assistant (decision 0072): explorations started,
// talked through with Doodle and handed off, the board read, the builder
// answered. Each press goes through the page's own buttons with the owner
// token, so nothing skips the planning the page asks for.

import { MISUSED, portOf, portProblem, readOptions } from "../command-line.ts";
import { Refused } from "../refused.ts";
import { type BoardRead, boardLines } from "./board.ts";
import { type Kobble, kobbleHere } from "./reach.ts";
import { answering, type ExplorationRead, explorationLines } from "./talk.ts";

type Out = (line: string) => void;

export const KOBBLE_USAGE = `software-factory kobble explorations         the running factory's explorations, by state
software-factory kobble explore <title> [--idea <text>]
                                             a new exploration, and Doodle begins on it
software-factory kobble show <X-n> [--all]   its talk with Doodle (the last messages), open choices
software-factory kobble say <X-n> <text>     the owner's words to Doodle
software-factory kobble wait <X-n> [--seconds <n>]
                                             wait until Doodle has answered, then show it
software-factory kobble hand-off <X-n>       send it to be built at once
software-factory kobble board [--all]        the cards not done (all with --all), stuck questions
software-factory kobble answer <card> <text> the owner's answer on a card the builder is stuck on
software-factory kobble page                 a link that lets a browser press the page's buttons; it works once
software-factory kobble history [--card <n>] [--step <name>] [--reason <code>] [--since <date>] [--until <date>] [--limit <n>] [--offset <n>]
                                             the last 30 days of the builder's runs as JSON: runs, retries, why each
                                             waited or stopped, and counts of runs and cards per reason
                                             (each with --port <port> when the factory's own record is missing)`;

const OPTIONS = {
  port: { type: "string" },
  idea: { type: "string" },
  all: { type: "boolean" },
  seconds: { type: "string" },
  card: { type: "string" },
  step: { type: "string" },
  reason: { type: "string" },
  since: { type: "string" },
  until: { type: "string" },
  limit: { type: "string" },
  offset: { type: "string" },
} as const;

const HISTORY_FILTERS = [
  "card",
  "step",
  "reason",
  "since",
  "until",
  "limit",
  "offset",
] as const;

type Values = {
  port?: string;
  idea?: string;
  all?: boolean;
  seconds?: string;
} & Partial<Record<(typeof HISTORY_FILTERS)[number], string>>;
type Verb = (
  kobble: Kobble,
  words: string[],
  values: Values,
) => Promise<string[]>;

const EXPLORATION = "/api/kobble/explorations";

const VERBS: Record<string, Verb | undefined> = {
  explorations: async (kobble) => {
    const lists =
      await kobble.read<
        Record<string, { id?: string; number?: number; title: string }[]>
      >(EXPLORATION);
    const lines = Object.entries(lists).flatMap(([state, rows]) =>
      Array.isArray(rows)
        ? rows.map(
            // Ideas from the board have a card number, not an id.
            (row) => {
              const id = row.id ?? "#" + String(row.number);
              return `${state.padEnd(10)} ${id.padEnd(6)} ${row.title}`;
            },
          )
        : [],
    );
    return lines.length > 0 ? lines : ["No explorations."];
  },
  explore: async (kobble, [title], values) => {
    const named = needed(title, "the exploration's title");
    const made = await kobble.press<{ exploration: { id: string } }>(
      EXPLORATION,
      {
        title: named,
        idea: values.idea ?? named,
      },
    );
    const id = made.exploration.id;
    await kobble.press(`${EXPLORATION}/start`, { id });
    return [`${id} started: ${kobble.address}/planning/${id}`];
  },
  show: async (kobble, [id], values) =>
    explorationLines(
      await readExploration(kobble, id),
      kobble.address,
      values.all === true,
    ),
  say: async (kobble, [id, ...words]) => {
    const text = needed(words.join(" "), "what to say");
    await kobble.press(`${EXPLORATION}/say`, {
      id: needed(id, "the exploration"),
      text,
    });
    return [`Said to Doodle in ${id ?? ""}.`];
  },
  wait: async (kobble, [id], values) => {
    const until = Date.now() + 1000 * Number(values.seconds ?? 600);
    let read = await readExploration(kobble, id);
    while (answering(read.talk) && Date.now() < until) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      read = await readExploration(kobble, id);
    }
    return explorationLines(read, kobble.address, false);
  },
  "hand-off": async (kobble, [id]) => {
    const sent = await kobble.press<{ leftToBolt?: string[] }>(
      `${EXPLORATION}/hand-off`,
      { id: needed(id, "the exploration") },
    );
    return [
      ...(sent.leftToBolt
        ? [
            "Left to Bolt to decide, written into the plan:",
            ...sent.leftToBolt.map((one) => `- ${one}`),
          ]
        : []),
      `${id ?? ""} is being handed off: kobble show ${id ?? ""} says when its card is made.`,
    ];
  },
  board: async (kobble, _words, values) =>
    boardLines(
      await kobble.read<BoardRead>("/api/kobble/factory"),
      values.all === true,
    ),
  history: async (kobble, _words, values) => {
    const query = new URLSearchParams();
    for (const name of HISTORY_FILTERS) {
      const value = values[name];
      if (value) query.set(name, value);
    }
    const history = await kobble.readAsOwner<unknown>(
      `/api/kobble/factory/history?${query.toString()}`,
    );
    return [JSON.stringify(history, null, 2)];
  },
  answer: async (kobble, [number, ...words]) => {
    const card = Number(needed(number, "the card's number"));
    const text = needed(words.join(" "), "the answer");
    await kobble.press("/api/work/answer", { number: card, text });
    return [`Answered on #${String(card)}.`];
  },
  // For a computer without a screen, where the page cannot open the browser.
  page: async (kobble) => {
    const { address } = await kobble.press<{ address: string }>(
      "/api/page/link",
      {},
    );
    return [address, "It works once, for two minutes."];
  },
};

// Runs one kobble command; its exit code.
export async function kobbleCommand(
  args: string[],
  from = process.cwd(),
  out: Out = (line) => {
    process.stdout.write(`${line}\n`);
  },
): Promise<number> {
  const asked = askedOf(args);
  if ("said" in asked) {
    out(asked.said);
    return asked.code;
  }
  try {
    const kobble = kobbleHere(from, asked.port);
    for (const line of await asked.act(kobble, asked.words, asked.values))
      out(line);
    return 0;
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    out(error.message);
    return 1;
  }
}

type Asked =
  | { act: Verb; words: string[]; values: Values; port: number | undefined }
  | { said: string; code: number };

// The command asked for, or what to say instead: the help, or what is wrong.
function askedOf(args: string[]): Asked {
  const read = readOptions(args, OPTIONS, "software-factory kobble");
  if ("problem" in read)
    return { said: `${read.problem}\n\n${KOBBLE_USAGE}`, code: MISUSED };
  const [verb, ...words] = read.positionals;
  if (!verb || verb === "help" || args.includes("--help"))
    return { said: KOBBLE_USAGE, code: 0 };
  const values = read.values as Values;
  const act = VERBS[verb];
  if (!act) {
    const wrong = `There is no kobble command “${verb}”.`;
    return { said: `${wrong}\n\n${KOBBLE_USAGE}`, code: MISUSED };
  }
  if (values.port === undefined) return { act, words, values, port: undefined };
  const port = portOf(values.port);
  if (port === null) return { said: portProblem("--port"), code: MISUSED };
  return { act, words, values, port };
}

function readExploration(
  kobble: Kobble,
  id: string | undefined,
): Promise<ExplorationRead> {
  const which = encodeURIComponent(needed(id, "the exploration (X-1)"));
  return kobble.read<ExplorationRead>(`/api/kobble/exploration?id=${which}`);
}

function needed(value: string | undefined, what: string): string {
  if (!value?.trim()) throw new Refused(`Say ${what}.\n\n${KOBBLE_USAGE}`);
  return value.trim();
}
