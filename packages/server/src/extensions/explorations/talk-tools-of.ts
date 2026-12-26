// The board's tools as Doodle's turn in one exploration has them: what
// changes the board or the plan, points at a thing, runs the app, sends,
// asks (board-tools.ts), each answered from what the conversation
// holds (talks.ts).

import type { KobbleStore } from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import { renameExploration } from "./actions.ts";
import { appKey, runAppTool } from "./run-app-acts.ts";
import { parkIdea } from "./parking.ts";
import type { Act } from "./board-acts.ts";
import type { BoardTools } from "./board-tools.ts";
import type { Asking } from "./asks.ts";
import { lookTokens } from "./design-words.ts";
import { dropping } from "./drop-tool.ts";
import type { ExpertInChat } from "./expert.ts";
import { handingOff } from "./hand-off-tool.ts";
import { beforeSending, type SendingOn } from "./last-read.ts";
import type { Makers } from "./makers.ts";
import { type CardSources, cardTools } from "./talk-card.ts";
import { expertWhen } from "./expert-prompt.ts";
import { drawnLikeTheProduct, onTheBoard } from "./talk-things.ts";
import type { ExplorationWorlds } from "./worlds.ts";

// What the tools of an exploration's turn are made of.
export type ToolsOn = {
  options: {
    project: string;
    root?: string;
    store: () => KobbleStore;
    worlds: ExplorationWorlds;
    onChange: () => void;
  } & CardSources;
  talk: Talk;
  asking: Asking;
  expert: ExpertInChat;
  makers: () => Makers;
  // The Expert's read before anything is sent (last-read.ts).
  sending: SendingOn;
  // A change to the board by the kobold: what it did and the board now.
  act: (act: Act) => { said: string };
  look: () => string;
  point: (thing: string) => void;
};

export function boardToolsOf(on: ToolsOn, id: string): BoardTools {
  const { options, asking, expert } = on;
  // What changes the board or the plan comes before the question box.
  const before = () => {
    asking.notAfterAsk(id);
  };
  const runApp = runAppTool(id, {
    makers: on.makers,
    expert,
    keyOf: (card) => appKey(options.store().board(id).things, card),
  });
  return {
    token: on.talk.token,
    act: async (act) => {
      await expert.beforeDrawing(id, act);
      before();
      const look = lookTokens(options.root ?? "", options.project);
      return on.act(drawnLikeTheProduct(act, look)).said;
    },
    look: on.look,
    point: (thing) => {
      onTheBoard(options.store(), id, thing);
      on.point(thing);
      return `Pointing at ${thing}.`;
    },
    runApp,
    handOff: handingOff(
      {
        store: () => options.store(),
        id,
        before: async () => {
          asking.refuseOpenQuestion(id);
          await expert.asks.gate(id, "hand-off");
          await readBeforeSending(on.sending, id);
        },
      },
      on.act,
      ({ split }) => on.makers().handOff(id, split),
    ),
    drop: dropping(
      { id, messages: () => [...on.talk.messages] },
      (exploration) => on.makers().drop(exploration),
    ),
    addIdea: (idea) => parkIdea(options, idea),
    expertWhen: expertWhen(options.root ?? ""),
    askExpert: (asked) => {
      expert.ask(id, asked, "kobold");
      return "The Expert is looking; its one point lands in the chat as its own message in a minute or two, and you hear it with the team's next words. Say so in a few words; do not answer for it.";
    },
    ask: (asked) => asking.ask(id, asked),
    ...namedCards(on, id, before),
  };
}

// The plan tool, which also names the exploration.
function namedCards(on: ToolsOn, id: string, before: () => void) {
  const { options } = on;
  const tools = cardTools({ ...options, id, beforeAsk: before });
  return {
    plan: async ({ named, ...input }: Parameters<typeof tools.plan>[0]) => {
      if (named) {
        renameExploration(options.store(), id, named);
        options.onChange();
      }
      return await tools.plan(input);
    },
  };
}

// Refused with what the Expert found, for the kobold to settle with the team.
async function readBeforeSending(on: SendingOn, id: string): Promise<void> {
  const stopped = await beforeSending(on, id);
  if (!stopped) return;
  throw new Refused(
    stopped.failed
      ? "The Expert could not read the plan through. Say so in a line; the team may send it anyway (call again when they say so)."
      : `The Expert read the plan and found (it is in the chat): ${stopped.found}\nSettle it with them; when they say to let Bolt decide, call again.`,
  );
}
