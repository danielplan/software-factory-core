// A web page on the board (the draw tool's kind page): a link card with the
// address and a line on what to look at there. Its page is read and
// photographed in the background (web-pages.ts), as a person's link is;
// the card is on the board at once.

import type { Thing } from "@software-factory/core";
import { inGroup } from "./board-groups.ts";
import { linked, newId, withThing } from "./board-things.ts";
import { type PageDealings, readPage, siteOf } from "./web-pages.ts";

export type PageAsked = {
  url: string;
  lookFor: string;
  from?: string;
  label?: string;
  group?: string;
};

export function addPage(
  on: PageDealings,
  id: string,
  asked: PageAsked,
): string {
  const url = new URL(asked.url).href;
  const board = on.store.board(id);
  const site = siteOf(url);
  const thing: Thing = inGroup(
    {
      id: newId(board, "link"),
      kind: "link",
      agreed: false,
      place: null,
      by: "kobold",
      url,
      title: site,
      site,
      lookFor: asked.lookFor.trim().slice(0, 200),
    },
    asked.group,
  );
  const from = board.things.some((one) => one.id === asked.from)
    ? asked.from
    : undefined;
  const added = withThing(board, thing);
  on.store.saveBoard(
    id,
    from ? linked(added, from, thing.id, asked.label?.trim() ?? "") : added,
  );
  on.onChange();
  void readPage(on, id, thing.id);
  const arrow = from ? `, linked from ${from}` : "";
  return `Added ${thing.id}${arrow}. Its title and a photo of the page come in the background, in a minute at most.`;
}
