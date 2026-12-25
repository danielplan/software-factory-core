// What a person does on an exploration's board: move a thing, mark it agreed
// or a sketch, choose an option, answer a choice in its own way (and tell
// the kobold the answer), change a picture's title, remove what they
// put there, and add a picture (pasted or dragged in). The kobold hears of
// it with their next words, except a picked option, which is said in the
// conversation at once. The things they attach to what they say. Notes,
// links and drawings are theirs too: own-things.ts.

import {
  DRAWING_REACTIONS,
  type KobbleStore,
  type Thing,
  pickedWords as askSaid,
} from "@software-factory/core";
import { z } from "zod";

import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { savePictureData } from "./board-pictures.ts";
import { newId, thingOf, withThing } from "./board-things.ts";
import type { LineAct } from "./card.ts";
import { answerWords } from "./choice-modes.ts";
import { pickedPartWords, reactionWords, saidWords } from "./drawings.ts";
import { personWords } from "./person-words.ts";
import {
  brokeActSchema,
  cardBroke,
  sendActSchema,
  sketchSent,
} from "./sketch-send.ts";
import type { ExplorationTalks } from "./talks.ts";

// One of an open part's answers, picked in a screen sketch: said to the
// kobold, which redraws the sketch with it (drawings.ts, pickedPartWords).
const partActSchema = z.object({
  act: z.literal("part"),
  id: z.string(),
  screen: z.number().int().min(0).max(3).optional(),
  part: z.number().int().min(0).max(15),
  picked: z.string().trim().min(1),
});

// A click on a spot of a sketch that says something (data-say): its words,
// said to the kobold as the team's own (drawings.ts, saidWords).
const sayActSchema = z.object({
  act: z.literal("say"),
  id: z.string(),
  words: z.string().trim().min(1),
});

const actSchema = z.discriminatedUnion("act", [
  brokeActSchema,
  z.object({
    act: z.literal("move"),
    id: z.string(),
    x: z.number(),
    y: z.number(),
  }),
  z.object({
    act: z.literal("agree"),
    id: z.string(),
    agreed: z.boolean(),
    variant: z.string().optional(),
  }),
  z.object({
    act: z.literal("choose"),
    id: z.string(),
    option: z.string().nullable(),
  }),
  z.object({ act: z.literal("remove"), id: z.string() }),
  // Another version of a card shown, or a card put away brought back.
  z.object({
    act: z.literal("version"),
    id: z.string(),
    shown: z.number().int().nonnegative(),
  }),
  z.object({ act: z.literal("back"), ids: z.array(z.string()).min(1) }),
  // Looks right, or a comment on a drawing (an older No still counts).
  z.object({
    act: z.literal("react"),
    id: z.string(),
    reaction: z.enum(DRAWING_REACTIONS),
    words: z.string().max(500).optional(),
  }),
  z.object({ act: z.literal("show"), id: z.string(), variant: z.string() }),
  // One of the ways side by side, picked (drawings.ts).
  z.object({ act: z.literal("pick-way"), id: z.string() }),
  // A tap on a part of a screen sketch (drawings.ts, partWords).
  partActSchema,
  sayActSchema,
  sendActSchema,
  z.object({
    act: z.literal("change"),
    id: z.string(),
    title: z.string().min(1),
  }),
  // A choice answered in its own way (choice-modes.ts).
  z.object({
    act: z.literal("answer"),
    id: z.string(),
    picked: z.array(z.string()).optional(),
    scope: z.record(z.string(), z.string()).optional(),
    order: z.array(z.string()).optional(),
    value: z.number().nullable().optional(),
  }),
]);

// "Tell Doodle": the answer given on a choice, said in the conversation.
const tellSchema = z.object({ act: z.literal("tell"), id: z.string() });

const lineActSchema = z.discriminatedUnion("act", [
  z.object({ act: z.literal("agree"), lines: z.array(z.string()).min(1) }),
  z.object({ act: z.literal("question"), line: z.string() }),
  z.object({
    act: z.literal("change"),
    line: z.string(),
    words: z.string().trim().min(1),
  }),
]);

// What a person does to the plan card's lines.
export function lineActOf(body: unknown): LineAct {
  const parsed = lineActSchema.safeParse((body as { do?: unknown } | null)?.do);
  if (!parsed.success)
    throw new Refused("That is not something the card does.");
  return parsed.data;
}

export function personActs(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  body: unknown,
): void {
  const asked = (body as { do?: unknown } | null)?.do;
  const tell = tellSchema.safeParse(asked);
  if (tell.success) {
    void talks.say(id, toldWords(store, id, tell.data.id));
    return;
  }
  const parsed = actSchema.safeParse(asked);
  if (!parsed.success)
    throw new Refused("That is not something the board does.");
  if (isSaid(parsed.data)) {
    saidOnDrawing(store, talks, id, parsed.data);
    return;
  }
  if (parsed.data.act === "broke") {
    cardBroke(store, talks, id, parsed.data.id);
    return;
  }
  const act: Act = parsed.data;
  const board = store.board(id);
  if (answeredOnBoard(store, talks, id, act)) return;
  if (act.act === "remove" && thingOf(board, act.id).by !== "person")
    throw new Refused(
      "Only what a person put on the board can be removed here.",
    );
  talks.act(id, act, "person");
  if (act.act === "move") return;
  const words = personWords(act, board);
  const picked =
    act.act === "react" ? reactionWords(board, act) : pickedWords(act, board);
  // Picking an option, or answering a drawing, is said in the
  // conversation, so the kobold goes on at once; while it is still answering, it hears it with the next words.
  if (picked)
    void talks.say(id, picked).catch(() => {
      talks.personDid(id, words);
    });
  else talks.personDid(id, words);
}

type Said = z.infer<
  typeof partActSchema | typeof sayActSchema | typeof sendActSchema
>;

const isSaid = (act: z.infer<typeof actSchema>): act is Said =>
  ["part", "say", "send"].includes(act.act);

// A tap on an open spot's answer, a click on a spot that says something, or
// Send under an interactive sketch: the team's own words.
function saidOnDrawing(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  act: Said,
): void {
  if (act.act === "send") {
    sketchSent(store, talks, id, act);
    return;
  }
  const words =
    act.act === "part"
      ? pickedPartWords(store.board(id), act)
      : saidWords(store.board(id), act);
  talks.asking.personSaid(id);
  void talks.say(id, words);
}

// What was tapped, as the question's answer calls it.
function labelTapped(
  thing: Thing,
  act: Extract<Act, { act: "choose" | "pick-way" }>,
): string | undefined {
  if (act.act === "pick-way")
    return thing.kind === "drawing" ? thing.title : undefined;
  if (thing.kind !== "choice") return undefined;
  return thing.options.find((one) => one.key === act.option)?.name;
}

// A tap on a table's column or on a way that shows the chat's question: the
// same answer as the tap in the chat, heard once. Whether it was one.
function answeredOnBoard(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  act: Act,
): boolean {
  if (act.act !== "choose" && act.act !== "pick-way") return false;
  const ask = talks.asking.showing(id, act.id);
  if (ask?.kind !== "answers") return false;
  const label = labelTapped(thingOf(store.board(id), act.id), act);
  // The picked column tapped again, or a second quick tap: nothing new.
  if (!label) return true;
  const before = ask.answered;
  if (before && "picked" in before && before.picked.includes(label))
    return true;
  talks.asking.tapped(id, ask.id, [label], before !== undefined);
  void talks.say(id, askSaid(ask, [label]));
  return true;
}

// "I pick B: Send everyone at once." for an option picked on a choice;
// "I pick way B: Overview first." for one of the ways side by side.
function pickedWords(act: Act, board: ReturnType<KobbleStore["board"]>) {
  if (act.act === "pick-way") {
    const way = board.things.find((one) => one.id === act.id);
    if (way?.kind !== "drawing" || !way.way) return null;
    const kind = way.technical ? "the technical way" : "way";
    return `I pick ${kind} ${way.way}: ${way.title}.`;
  }
  if (act.act !== "choose" || !act.option) return null;
  const choice = board.things.find((one) => one.id === act.id);
  if (choice?.kind !== "choice") return null;
  const option = choice.options.find((one) => one.key === act.option);
  return option ? `I pick ${option.key}: ${option.name}.` : null;
}

// "My answer on “How long before pickup?”: 2 hours."
function toldWords(store: KobbleStore, id: string, thing: string): string {
  const choice = thingOf(store.board(id), thing);
  if (choice.kind !== "choice") throw new Refused(`${thing} is not a choice.`);
  const answer = answerWords(choice);
  if (!answer) throw new Refused("Answer it on the board first.");
  return `My answer on “${choice.title}”: ${answer}.`;
}

export function attachedIn(body: unknown): string[] {
  const attached = (body as { attached?: unknown } | null)?.attached;
  return Array.isArray(attached)
    ? attached.filter((one): one is string => typeof one === "string")
    : [];
}

export function addPicture(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  body: unknown,
): Thing {
  const { title, data, x, y } = z
    .object({
      title: z.string().trim().min(1).default("Picture"),
      data: z.string(),
      // Where on the board it was dropped or pasted (not laid out).
      x: z.number().optional(),
      y: z.number().optional(),
    })
    .catch({ title: "Picture", data: "" })
    .parse(body);
  const image = savePictureData(store, id, data);
  const board = store.board(id);
  const thing: Thing = {
    id: newId(board, "picture"),
    kind: "picture",
    agreed: false,
    place: x !== undefined && y !== undefined ? { x, y } : null,
    by: "person",
    title: title.slice(0, 80),
    image,
  };
  store.saveBoard(id, withThing(board, thing));
  talks.personDid(id, `added a picture, ${thing.id} (“${thing.title}”)`, [
    thing.id,
  ]);
  return thing;
}
