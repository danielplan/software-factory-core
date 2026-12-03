// What happens to a web page once its link is on a board (put there by a
// person or by the kobold), in the background: its preview is read (the
// title, site, picture and icon it shares, link-preview.ts) and the page
// is asked whether it may be shown in a frame (page-framing.ts), then a photo
// of the page is taken as it looks on a computer and kept with the board's
// other pictures. The photo is taken with Playwright's own command, as the
// prototypes' pictures are, one page at a time and never for an address on
// the computer or its local network. A page that cannot be read or
// photographed (too slow, it refuses) leaves the card as it was; nothing
// waits for it.

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { KobbleStore, Thing } from "@software-factory/core";

import {
  type Photograph,
  playwrightPhotograph,
} from "../../kobble/usage-pictures.ts";
import { saveBytes } from "./board-pictures.ts";
import { withThing } from "./board-things.ts";
import { type Look, lookAtPage, onTheWeb } from "./link-preview.ts";
import { type MayFrame, mayFrame } from "./page-framing.ts";

// How a page is read, asked whether it may be framed and photographed: the
// web and Playwright, unless a test says.
export type PageReading = {
  look?: Look;
  frame?: MayFrame;
  photograph?: Photograph;
};

export type PageDealings = PageReading & {
  store: KobbleStore;
  onChange: () => void;
};

// A computer's width, as the prototypes are photographed.
const COMPUTER = "1440,900";
// Long enough for a slow page and a browser that starts first.
const PHOTO_MS = 60_000;
// Up to 3.75 MB, as Claude takes pictures.
const MOST_BYTES = (5 * 1024 * 1024 * 3) / 4;

// One photo at a time: each starts a browser.
let queue: Promise<unknown> = Promise.resolve();

function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const turn = queue.then(work, work);
  queue = turn.catch(() => undefined);
  return turn;
}

function withinTime<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("The page took too long."));
    }, ms);
  });
  return Promise.race([work, late]).finally(() => {
    clearTimeout(timer);
  });
}

// The page as it looks on a computer, or nothing when it cannot be taken.
export async function photoOfPage(
  url: string,
  photograph: Photograph = playwrightPhotograph,
  ms = PHOTO_MS,
): Promise<Uint8Array | null> {
  if (!onTheWeb(url)) return null;
  const folder = mkdtempSync(join(tmpdir(), "kobble-page-"));
  const file = join(folder, "page.png");
  try {
    await inTurn(() => withinTime(photograph(url, file, COMPUTER), ms));
    const bytes = readFileSync(file);
    return bytes.length > 0 && bytes.length <= MOST_BYTES ? bytes : null;
  } catch {
    return null;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// The link card as it is now on the board, changed, when it is still there.
function changeCard(
  on: PageDealings,
  id: string,
  thing: string,
  change: (card: LinkCard) => LinkCard,
): void {
  const board = on.store.board(id);
  const card = board.things.find((one) => one.id === thing);
  if (card?.kind !== "link") return;
  on.store.saveBoard(id, withThing(board, change(card)));
  on.onChange();
}

type LinkCard = Extract<Thing, { kind: "link" }>;

// The card with what its page shares, when it shares something.
async function previewed(on: PageDealings, id: string, thing: string) {
  const url = cardUrl(on, id, thing);
  if (!url) return;
  const shared = await (on.look ?? lookAtPage)(url);
  const save = (picture: typeof shared.image) =>
    picture ? saveBytes(on.store, id, picture.bytes, picture.kind) : undefined;
  const image = save(shared.image);
  const icon = save(shared.icon);
  changeCard(on, id, thing, (card) => ({
    ...card,
    title: shared.title?.trim().slice(0, 200) || card.title,
    site: shared.site?.trim().slice(0, 100) || card.site,
    ...(image ? { preview: image } : {}),
    ...(icon ? { icon } : {}),
  }));
}

// The card with a photo of its page, when one could be taken.
async function photographed(on: PageDealings, id: string, thing: string) {
  const url = cardUrl(on, id, thing);
  if (!url) return;
  const bytes = await photoOfPage(url, on.photograph);
  if (!bytes || !cardUrl(on, id, thing)) return;
  const page = saveBytes(on.store, id, bytes, "png");
  changeCard(on, id, thing, (card) => ({ ...card, page }));
}

function cardUrl(on: PageDealings, id: string, thing: string): string | null {
  const card = on.store.board(id).things.find((one) => one.id === thing);
  return card?.kind === "link" ? card.url : null;
}

// The card marked with whether its page may be shown in a frame on it.
async function framed(on: PageDealings, id: string, thing: string) {
  const url = cardUrl(on, id, thing);
  if (!url) return;
  const allowed = await (on.frame ?? mayFrame)(url);
  changeCard(on, id, thing, (card) => ({ ...card, framed: allowed }));
}

// Reads a link's page and asks whether it may be framed, then photographs
// it; `read` is called once the preview is in (or could not be had),
// before the slower photo.
export async function readPage(
  on: PageDealings,
  id: string,
  thing: string,
  read: () => void = () => undefined,
): Promise<void> {
  // When a page cannot be read or asked, the card stays as it was.
  const quietly = (work: Promise<void>) => work.catch(() => undefined);
  await Promise.all([
    quietly(previewed(on, id, thing)),
    quietly(framed(on, id, thing)),
  ]);
  read();
  try {
    await photographed(on, id, thing);
  } catch {
    // The card stays without a photo.
  }
}

// A page's site, as people say it: the address's name without www.
export const siteOf = (address: string) =>
  new URL(address).hostname.replace(/^www\./, "");
