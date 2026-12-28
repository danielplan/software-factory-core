// The conversation with the kobold about an exploration: what the person
// says (also while it answers or builds: it joins that run), a tap on one of its quick questions,
// Stop, and Try again after the explorer stopped.

import type { KobbleStore } from "@software-factory/core";

import type { Route } from "../../http.ts";
import { field, text } from "../../asked.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { savedChatPictures } from "./chat-pictures.ts";
import { attachedIn } from "./person-acts.ts";
import type { ExplorationTalks } from "./talks.ts";

// The team's words when the page sends none, and what Doodle is told beside
// them (as "since you last spoke, they …").
export function talkRoutes(
  store: () => KobbleStore,
  talks: ExplorationTalks,
  button: (act: (body: unknown) => unknown) => Route,
): Record<string, Route> {
  const id = (body: unknown) => explorationOf(store(), field(body, "id")).id;
  return {
    "POST /api/kobble/explorations/say": button((body) => {
      const words = text(body, "text");
      if (!words.trim() && !hasPictures(body))
        throw new Refused("Say something first.");
      const pictures = savedChatPictures(store(), id(body), body);
      talks.asking.personSaid(id(body));
      void talks.say(
        id(body),
        words,
        attachedIn(body),
        spokenIn(body),
        pictures,
      );
    }),
    // A tap on a quick question of Doodle's, with the words it sends.
    "POST /api/kobble/explorations/answer": button((body) => {
      const asked = body as { picked?: unknown } | null;
      const picked = Array.isArray(asked?.picked)
        ? asked.picked.filter((one): one is string => typeof one === "string")
        : [];
      const words = field(body, "text");
      const change = (body as { change?: unknown } | null)?.change === true;
      if ((body as { bolt?: unknown } | null)?.bolt === true)
        talks.asking.bolt(id(body), field(body, "ask"));
      else talks.asking.tapped(id(body), field(body, "ask"), picked, change);
      void talks.say(id(body), words);
    }),
    "POST /api/kobble/explorations/forget": button((body) => {
      const path = field(body, "path");
      talks.forget(id(body), { path, line: field(body, "line") });
    }),
    "POST /api/kobble/explorations/again": button((body) => {
      void again(talks, id(body));
    }),
    "POST /api/kobble/explorations/stop": button((body) => {
      talks.talk(id(body)).stop();
    }),
  };
}

// Whether pictures came with the words (which may then be none).
function hasPictures(body: unknown): boolean {
  const given = (body as { pictures?: unknown } | null)?.pictures;
  return Array.isArray(given) && given.length > 0;
}

// The language the person spoke in, when they talked instead of typing.
function spokenIn(body: unknown): string | undefined {
  const value = (body as { spokenIn?: unknown } | null)?.spokenIn;
  return typeof value === "string" && value.trim() ? value : undefined;
}

// Try again after the explorer stopped: the person's last words said again
// (taken back first, so the chat has them once), or, when there were none,
// the explorer's first look.
async function again(talks: ExplorationTalks, id: string): Promise<void> {
  const talk = talks.talk(id);
  if (talk.working || talk.problem === null) return;
  const words = talk.takeBack();
  if (words === null) await talks.begin(id);
  else await talks.say(id, words);
}
