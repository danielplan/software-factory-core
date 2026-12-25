// The drawings that show what was agreed, as pictures for the card. A drawing
// in HTML or SVG says most in how it looks, and its labels alone lose that
// (the stage line of #581 reached the builder as "✓ | 🔨 | 3 | 4"). At
// hand-off each such drawing is drawn by the browser the factory already
// uses and kept in the exploration's pictures/ folder, where the builder
// reads it and the card carries it. The ways not picked, and drawings
// the team turned down, are left out. A drawing that cannot be drawn stays as
// its labels, and the card says so.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import {
  type Board,
  CARD_STYLES,
  FACTORY_FOLDER,
  frameDocument,
  HTML_FRAME_WIDTH,
  type KobbleStore,
  KOBBLE_FOLDER,
  notesScript,
  PICTURE_FIT,
  pictureDocument,
  runsApp,
  shownVersion,
  sketchPictureDocument,
  type Thing,
} from "@software-factory/core";

import type { Photograph } from "../../kobble/usage-pictures.ts";
import { cardRefs } from "./card.ts";
import { pictureName, picturesFolder } from "./version-pictures.ts";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type CardThing = Extract<Thing, { kind: "card" }>;
type HtmlDrawing = Extract<DrawingThing["drawing"], { form: "html" }>;

// A drawing's picture: its file in the exploration's pictures/ folder and
// the path the card names it by (the board takes it to where the card is).
export type Pictured = Map<string, { file: string; link: string }>;

// The board's drawings that show what was agreed: not one set aside, not
// one the team turned down, and of the ways side by side only the picked one.
export function shownDrawings(board: Board | undefined): DrawingThing[] {
  return (board?.things ?? []).filter(
    (one): one is DrawingThing =>
      one.kind === "drawing" &&
      !one.aside &&
      one.reaction !== "no" &&
      (!one.way || one.reaction === "yes"),
  );
}

// Those drawn in HTML or SVG: the ones a picture says more than words about.
export function agreedDrawings(board: Board | undefined): DrawingThing[] {
  return shownDrawings(board).filter((one) => one.drawing.form === "html");
}

// Where a picture is kept, from the project's folder.
export function pictureWhere(exploration: string, file: string): string {
  return `${FACTORY_FOLDER}/${KOBBLE_FOLDER}/explorations/${exploration}/pictures/${file}`;
}

// A browser that starts for the first time may fetch itself: long enough for
// that, but a hand-off never waits for ever.
const DRAW_MS = 60_000;

// As wide as the board's card starts a drawing (the document widens itself
// for one that needs it), and as short as the browser lets a window be: the
// whole page is taken, so the picture is as big as the drawing is, not as the
// window.
const SIZE = `${String(HTML_FRAME_WIDTH)},1`;
// A sketch that is run sits in a frame apart, which the browser draws only
// where the window shows it: its window holds the tallest frame there is.
export const sketchWindow = `${String(HTML_FRAME_WIDTH)},4000`;

// Doodle's notes on a sketch run for its picture, as on the other pictures.
const NOTES = { new: "New: {label}", open: "? {label}", hidden: false };

// What drawing one picture needs: where it is kept, the browser, and how long
// the browser may take.
type DrawingWork = {
  store: KobbleStore;
  exploration: string;
  photograph: Photograph;
  waitMs?: number;
  // The factory's folder, where the pictures of the app's versions are.
  root?: string;
};

// An interactive sketch is pictured in the state that was sent: from the
// picture taken then, or, with none kept, by running it as far apart as the
// board does.
function sketchRun(
  thing: DrawingThing | CardThing,
  drawing: HtmlDrawing,
): string | null {
  if (thing.kind !== "drawing" || !drawing.interactive || thing.sent?.html)
    return null;
  return sketchPictureDocument(drawing.html, drawing.tokens ?? {}, {
    state: thing.sent?.state ?? null,
    notes: NOTES,
  });
}

// One drawing's picture in the exploration's folder (the one kept by an
// earlier hand-off when the drawing is the same).
async function drawn(
  on: DrawingWork,
  thing: DrawingThing | CardThing,
  drawing: HtmlDrawing,
): Promise<string> {
  // The board's own document for the drawing, not clickable, and its hash
  // follows all of it: the drawing's tokens too, how it is fitted and how
  // Doodle's notes are drawn (a picture kept before either changed is drawn
  // again).
  const run = sketchRun(thing, drawing);
  const html =
    (thing.kind === "drawing" ? thing.sent?.html : undefined) ?? drawing.html;
  const hash = createHash("sha1")
    .update(run ?? frameDocument(html, drawing.tokens, false))
    .update(`${SIZE}${PICTURE_FIT}${notesScript()}`)
    .digest("hex")
    .slice(0, 8);
  const name = `${thing.id}-${hash}.png`;
  if (on.store.ownFile(on.exploration, "pictures", name)) return name;
  const folder = mkdtempSync(join(tmpdir(), "drawing-"));
  try {
    const file = join(folder, "drawing.html");
    writeFileSync(file, run ?? pictureDocument(html, drawing.tokens));
    const shot = join(folder, "drawing.png");
    const limit = AbortSignal.timeout(on.waitMs ?? DRAW_MS);
    await Promise.race([
      on.photograph(
        pathToFileURL(file).href,
        shot,
        run ? sketchWindow : SIZE,
        true,
      ),
      new Promise<never>((_, reject) => {
        limit.addEventListener("abort", () => {
          reject(new Error("The browser took too long."));
        });
      }),
    ]);
    // Named from the drawing, so a hand-off again finds it.
    return on.store.saveOwn(
      on.exploration,
      "pictures",
      name,
      readFileSync(shot),
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// The cards the plan points at (card.ts: cardRefs), each pictured as the
// version shown.
function shownCards(board: Board | undefined, plan = ""): CardThing[] {
  const wanted = new Set(cardRefs(plan));
  return (board?.things ?? []).filter(
    (one): one is CardThing => one.kind === "card" && wanted.has(one.id),
  );
}

// What is drawn for a thing: an HTML drawing, or a card's page.
function asDrawing(thing: DrawingThing | CardThing): HtmlDrawing | null {
  if (thing.kind === "drawing")
    return thing.drawing.form === "html" ? thing.drawing : null;
  const version = shownVersion(thing);
  const html =
    version.format === "html"
      ? `<style>${CARD_STYLES}</style>${version.content}`
      : `<pre style="white-space:pre-wrap;font:inherit">${escaped(version.content)}</pre>`;
  return { form: "html", html };
}

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

// The card that runs the app shows the app, not its one line of words: the
// last picture taken of a version of it, kept with the other pictures.
function appPicture(
  on: DrawingWork,
  thing: CardThing & { key: string },
): string | null {
  const taken = (thing.history ?? []).findLast(
    (one) => one.commit && (one.pictures?.length ?? 0) > 0,
  );
  if (!taken?.commit || !on.root) return null;
  const name = pictureName(thing.key, taken.commit, taken.pictures?.[0] ?? "");
  const file = join(picturesFolder(on.root, on.exploration), name);
  if (!existsSync(file)) return null;
  return on.store.saveOwn(
    on.exploration,
    "pictures",
    `${thing.id}-${taken.commit.slice(0, 8)}.png`,
    readFileSync(file),
  );
}

// The picture of one thing: taken before (the app's), or drawn now.
async function pictureOfThing(
  on: DrawingWork,
  thing: DrawingThing | CardThing,
): Promise<string | null> {
  if (thing.kind === "card" && runsApp(thing)) return appPicture(on, thing);
  const drawing = asDrawing(thing);
  return drawing ? await drawn(on, thing, drawing) : null;
}

// Each agreed drawing in HTML, and each card the plan shows, drawn and kept; one the browser cannot draw is
// left out (its labels carry it).
export async function pictureDrawings(
  on: DrawingWork & { board: Board | undefined; plan?: string },
): Promise<Pictured> {
  const made: Pictured = new Map();
  for (const thing of [
    ...agreedDrawings(on.board),
    ...shownCards(on.board, on.plan),
  ]) {
    try {
      const file = await pictureOfThing(on, thing);
      if (!file) continue;
      const path = pictureWhere(on.exploration, file);
      made.set(thing.id, { file, link: path });
    } catch {
      // Left as its labels.
    }
  }
  return made;
}
