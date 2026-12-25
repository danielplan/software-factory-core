// Explorations' plug into Sprocket: a new idea handed to Doodle (an
// exploration, started), one parked for later, a word passed to Doodle on
// an exploration there is. Heard only while Explorations is installed.

import type { KobbleStore } from "@software-factory/core";
import { z } from "zod";

import type { PersonasPlug } from "../../plugs/personas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import { Refused } from "../../refused.ts";
import { newExploration, startExploration } from "./actions.ts";
import { keepIdea } from "./parking.ts";
import { handOff, type SupportPlug } from "../../kobble/support-plug.ts";
import { detailOf } from "../../kobble/support-shown.ts";

const idea = {
  title: z.string().min(1).describe("A few words."),
  idea: z
    .string()
    .describe("The idea in the person's own words, a line or two."),
  persona: z
    .string()
    .optional()
    .describe("A persona's id, when one fits (list_personas)."),
};

export const exploreAt = (id: string) =>
  `/explorations/${encodeURIComponent(id)}`;

const GUIDE = `**Explorations** (\`/explorations\`): an idea thought through with Doodle, the explorer kobold, on a whiteboard; Doodle builds prototypes of it itself, and the one the team agrees on is handed off to the Factory as a card. A change or new idea for the team's product, small or large (also a team's own extension, when Kobble cannot do something): \`explore_with_doodle\` right away, with a short title and the idea in their words: Doodle plans it with them in your window, where they are, and nothing is built until they hand it off, so it needs no yes. Never plan it yourself. An idea only to keep for later: \`add_exploration\` keeps it as a signal in Signals (say its number), where the team decides what to do with it; it is never an exploration. Something to tell Doodle about an exploration there is (find it with \`list_explorations\`): \`tell_doodle\`. A prototype is asked for with Doodle, in the exploration.`;

type On = {
  store: () => KobbleStore;
  // Personas' plug: the persona an idea is for must be there.
  personas: () => PersonasPlug | null;
  // Signals' plug: a parked idea is kept there.
  signals: () => SignalsPlug | null;
  talks: {
    window: { plan: (id: string) => void };
    begin: (id: string) => Promise<void>;
    say: (id: string, text: string) => Promise<void>;
  };
  changed: (what: string) => void;
};

export function explorationsPlug(on: On): SupportPlug {
  return {
    extension: "explorations",
    pages: ["explore"],
    guide: GUIDE,
    handOffs: [
      listExplorations(on),
      exploreWithDoodle(on),
      parkIdeaTool(on),
      tellDoodle(on),
    ],
  };
}

function listExplorations(on: On) {
  return handOff({
    name: "list_explorations",
    description: "The explorations there are: id, title, where they are.",
    run: () => {
      const all = on.store().all("explorations");
      return {
        said:
          all.length === 0
            ? "No explorations yet."
            : all
                .map((one) => `- ${one.id}: ${one.title} (${one.status})`)
                .join("\n"),
      };
    },
  });
}

function exploreWithDoodle(on: On) {
  return handOff({
    name: "explore_with_doodle",
    description:
      "Hands a change or new idea for the product to Doodle: a new exploration, started, planned with Doodle in Sprocket's window where the person is. Needs no yes: nothing is built until they hand the plan off.",
    input: idea,
    run: (args) => {
      const made = newExploration(on.store(), args, on.personas());
      startExploration(on.store(), made.id);
      on.talks.window.plan(made.id);
      void on.talks.begin(made.id);
      on.changed("explorations");
      return { said: "Handed to Doodle.", join: made.id };
    },
  });
}

function parkIdeaTool(on: On) {
  return handOff({
    name: "add_exploration",
    description:
      "Parks an idea for later as a signal in Signals, where the team decides what to do with it. Only once the team agreed to what you will add.",
    input: idea,
    run: (args) => {
      const { said, id } = keepIdea(
        {
          signals: on.signals,
          personas: on.personas,
          onChange: () => {
            on.changed("signals");
          },
        },
        args,
      );
      return {
        said,
        shown: { kind: "signal", id, detail: detailOf(args.title) },
      };
    },
  });
}

function tellDoodle(on: On) {
  return handOff({
    name: "tell_doodle",
    description:
      "Passes the person's words to Doodle on an exploration there is, and takes them there to carry on with Doodle.",
    input: {
      exploration: z.string().describe("Its id, from list_explorations."),
      words: z.string().min(1).describe("What they want Doodle to hear."),
    },
    run: ({ exploration, words }) => {
      if (!on.store().get("explorations", exploration))
        throw new Refused(`There is no exploration “${exploration}”.`);
      startExploration(on.store(), exploration);
      void on.talks.say(exploration, `(Passed on by Sprocket.) ${words}`);
      on.changed("explorations");
      return { said: "Told Doodle.", to: exploreAt(exploration) };
    },
  });
}
