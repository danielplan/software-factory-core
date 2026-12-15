// The feedback board's routes: what is on it (to find a similar post), what
// this person sent and where each stands, and sending (a new post, or a 👍
// on one there). Sending uses the person's own sign-in on the code host
// that keeps the core's repository.

import { join } from "node:path";

import {
  type Claude,
  CORE_VERSION,
  FACTORY_FOLDER,
} from "@software-factory/core";

import { type CodeHosts, kobbleHome } from "../code-host.ts";
import type { Route } from "../http.ts";
import { field } from "../asked.ts";
import type { PersonasPlug } from "../plugs/personas.ts";
import type { SignalsPlug } from "../plugs/signals.ts";
import { Refused } from "../refused.ts";
import { FeedbackArrivals } from "./arrivals.ts";
import { FeedbackBoard, KINDS, type Kind, type Post } from "./board.ts";
import { report } from "./report.ts";
import { teamWordsOf, type TeamWords } from "./team-words.ts";

export type FeedbackView = {
  board: string;
  url: string;
  // Signed in to the code host as.
  login: string | null;
  // The posts on the board, to find a similar one.
  posts: Post[];
  // What this person sent, or gave a 👍, newest first, as the board has it.
  mine: (Post & { own: boolean })[];
};

type Options = {
  project: string;
  // The code hosts: the core's repository is on the one its release
  // source names.
  hosts: CodeHosts;
  claude: Claude;
  // Where its posts arrive and who they are matched to: Signals' and
  // Personas' plugs, none while each is not installed.
  signals: () => SignalsPlug | null;
  personas: () => PersonasPlug | null;
  changed: () => void;
  // Signals changed (some arrived, or a persona was changed).
  onSignals: () => void;
  // The core's release source ("<host>:<repository>"), for the tests.
  source?: string;
};

export function feedbackRoutes(options: Options) {
  const { project, changed } = options;
  const factory = join(project, FACTORY_FOLDER);
  const board = new FeedbackBoard(
    kobbleHome(options.hosts, factory, options.source),
    join(factory, "settings", "feedback-sent.json"),
  );
  const arrivals = new FeedbackArrivals({
    board,
    signals: options.signals,
    personas: options.personas,
    claude: options.claude,
    factory,
    cwd: project,
    onChange: () => {
      changed();
      options.onSignals();
    },
  });
  const routes = {
    ...boardRoutes(board, changed),
    ...reportRoute(board, changed, () => teamWordsOf(project, factory)),
    ...personaRoute(options),
  };
  return { routes, arrivals };
}

// What Sprocket sends about Kobble itself: checked for the team's words and
// secrets, and a 👍 on a post that says the same (report.ts).
function reportRoute(
  board: FeedbackBoard,
  changed: () => void,
  words: () => TeamWords,
): Record<string, Route> {
  return {
    "POST /api/feedback/report": async (body) => {
      const kind = field(body, "kind");
      if (!KINDS.includes(kind as Kind))
        throw new Refused("Say whether it is a bug or a wish.");
      const expected = (body as { expected?: unknown }).expected;
      const done = await report(board, words(), CORE_VERSION, {
        kind: kind as Kind,
        title: field(body, "title"),
        what: field(body, "what"),
        expected: typeof expected === "string" ? expected : "",
      });
      changed();
      return done;
    },
  };
}

// Changing or removing the persona the kobold matched to a post.
function personaRoute(options: Options): Record<string, Route> {
  return {
    "POST /api/feedback/persona": (body) => {
      const signals = options.signals();
      if (!signals) throw new Refused("Signals is not installed.");
      const id = field(body, "id");
      const persona = (body as { persona?: unknown } | null)?.persona;
      const signal = signals.get(id);
      if (signal?.source !== "feedback")
        throw new Refused("That is not a post from the feedback board.");
      if (persona !== null && typeof persona !== "string")
        throw new Refused("Say which persona, or none.");
      if (persona !== null && !options.personas()?.get(persona))
        throw new Refused("There is no such persona.");
      // A persona picked by a person has no reason of the kobold's.
      const rest = { ...signal, persona };
      delete rest.why;
      signals.change(rest);
      options.onSignals();
    },
  };
}

// What is on the board, what this person sent, and sending.
function boardRoutes(
  board: FeedbackBoard,
  changed: () => void,
): Record<string, Route> {
  return {
    "GET /api/feedback": async (): Promise<FeedbackView> => {
      const [login, posts] = await Promise.all([board.login(), board.posts()]);
      const mine = board.sent().flatMap((one) => {
        const post =
          posts.find((there) => there.number === one.number) ?? one.post;
        return post ? [{ ...post, own: one.own }] : [];
      });
      return {
        board: board.repository,
        url: board.url(),
        login,
        posts,
        mine,
      };
    },
    "POST /api/feedback/send": async (body) => {
      const kind = field(body, "kind");
      if (!KINDS.includes(kind as Kind))
        throw new Refused("Say whether it is a bug or a wish.");
      const title = field(body, "title").trim().slice(0, 200);
      const text = (body as { body?: unknown }).body;
      const post = await board.send(
        kind as Kind,
        title,
        typeof text === "string" ? text : "",
      );
      changed();
      return post;
    },
    "POST /api/feedback/thumb": async (body) => {
      const number = Number((body as { number?: unknown } | null)?.number);
      if (!Number.isInteger(number) || number < 1)
        throw new Refused("Say which post.");
      await board.thumb(number);
      changed();
    },
  };
}
