// The board's tools as Doodle's turn in one exploration has them: what
// changes the board or the plan, points at a thing, runs the app, sends,
// asks (board-tools.ts), each answered from what the conversation
// holds (talks.ts).

import type { KobbleStore } from "@software-factory/core";

import type { Talk } from "../../coach/talk.ts";
import { renameExploration } from "./actions.ts";
import { appKey, runAppTool } from "./run-app-acts.ts";
import { parkIdea } from "./parking.ts";
import type { Act } from "./board-acts.ts";
import { type LookAtBoard, lookAtBoard, picturesOf } from "./board-look.ts";
import type { BoardTools } from "./board-tools.ts";
import type { Asking } from "./asks.ts";
import { lookTokens } from "./design-words.ts";
import { dropping } from "./drop-tool.ts";
import type { ExpertInChat } from "./expert.ts";
import { handingOff } from "./hand-off-tool.ts";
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
    lookAtBoard?: LookAtBoard;
    onChange: () => void;
  } & CardSources;
  talk: Talk;
  asking: Asking;
  expert: ExpertInChat;
  makers: () => Makers;
  // A change to the board by the kobold: what it did and the board now.
  act: (act: Act) => { said: string };
  look: () => string;
  point: (thing: string) => void;
};

// `look`'s pictures: Kobble's page answers where its tools do.
const seeing =
  ({ options, talk }: ToolsOn, exploration: string) =>
  (card?: string) =>
    picturesOf(options.lookAtBoard ?? lookAtBoard, {
      page: talk.toolsUrl ? new URL(talk.toolsUrl).origin : "",
      exploration,
      ...(card ? { thing: card } : {}),
    });

export function boardToolsOf(on: ToolsOn, id: string): BoardTools {
  const { options, asking, expert } = on;
  const runApp = runAppTool(id, {
    makers: on.makers,
    keyOf: (card) => appKey(options.store().board(id).things, card),
  });
  return {
    token: on.talk.token,
    act: (act) => {
      const look = lookTokens(options.root ?? "", options.project);
      return on.act(drawnLikeTheProduct(act, look)).said;
    },
    look: on.look,
    see: seeing(on, id),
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
        already: () => on.makers().handOffSaid(id),
        before: () => {
          asking.refuseOpenQuestion(id);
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
    askExpert: (asked) => expert.call(id, asked),
    ask: async (asked) => {
      // The first time they are told what they'll get, the whole plan is
      // read first: what is found is asked instead.
      if (asked.kind === "ready") {
        asking.check(id, asked);
        const found = await expert.readBeforeReady(id);
        if (found) return `What they'll get is not shown yet. ${found}`;
      }
      return asking.ask(id, asked);
    },
    ...namedCards(on, id),
  };
}

// The plan tool, which also names the exploration.
function namedCards(on: ToolsOn, id: string) {
  const { options } = on;
  const tools = cardTools({ ...options, id });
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
