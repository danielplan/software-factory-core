// The page's routes to arrange the tickets (arrange.ts), and what the Sieve
// panel shows: its files and tools, as they are.

import { z } from "zod";

import type { Route } from "../../http.ts";
import type { Host } from "../../plugs/extension.ts";
import { Refused } from "../../refused.ts";
import { editTicket, moveSignal, placeTicket, putBack } from "./arrange.ts";
import { takeBack } from "./by-itself.ts";
import { changingOf } from "./changing.ts";
import { guideFiles } from "../../skill-folder.ts";
import type { Sorter } from "./sorter.ts";

const id = z.string().min(1);
const editSchema = z.object({
  group: id,
  title: z.string().max(200).optional(),
  detail: z.string().max(20_000).optional(),
  topic: z.string().max(60).nullable().optional(),
});
const placeSchema = z.object({
  group: id,
  next: z.boolean(),
  topic: z.string().max(60).nullable().optional(),
  before: id.nullable().default(null),
});
const moveSchema = z.object({ signal: id, to: id.nullable() });
const backSchema = z.object({ at: id });

function read<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Refused("That could not be read.");
  return parsed.data;
}

export function arrangeRoutes(
  host: Host,
  sorter: Sorter,
): Record<string, Route> {
  const changing = changingOf(host);
  // A ticket being handed off or dismissed is left alone.
  const free = (group: string) => {
    if (sorter.busy().has(group))
      throw new Refused("It is being worked on now: try again in a moment.");
  };
  const done = () => {
    void sorter.writeBoard();
    return { sorting: sorter.view() };
  };
  return {
    "POST /api/kobble/signals/group/edit": changing((body) => {
      const { group, ...edit } = read(editSchema, body);
      free(group);
      editTicket(host.store(), group, edit);
      return done();
    }),
    "POST /api/kobble/signals/group/place": changing((body) => {
      const { group, ...place } = read(placeSchema, body);
      free(group);
      placeTicket(host.store(), group, place);
      return done();
    }),
    "POST /api/kobble/signals/move": changing((body) => {
      const { signal, to } = read(moveSchema, body);
      moveSignal(host.store(), signal, to);
      return done();
    }),
    "POST /api/kobble/signals/back": changing(async (body) => {
      await putBack(host.store(), read(backSchema, body).at, host.cards);
      return done();
    }),
    "POST /api/kobble/signals/take-back": changing(async (body) => {
      const { at } = read(backSchema, body);
      await takeBack(at, { store: host.store(), cards: host.cards });
      return done();
    }),
    "GET /api/kobble/signals/sieve": () => ({
      files: guideFiles(host.factory, "sieve"),
    }),
  };
}
