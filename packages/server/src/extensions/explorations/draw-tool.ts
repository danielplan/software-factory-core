// Doodle's `draw` tool: everything it puts on the board as a picture, in one
// tool. A drawing in HTML or SVG, drawn freely (drawing-html.ts says what it
// may hold); a Mermaid diagram of how bigger parts connect; a real web page,
// photographed; a comparison table (table-draw.ts). With an id it is changed
// in place, never added twice.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { checkHtml } from "./drawing-html.ts";
import type { Way } from "./drawings.ts";
import { FROM, fromOf } from "./from-input.ts";
import { TABLE_INPUT, tableAct } from "./table-draw.ts";
import type { PageAsked } from "./page-tool.ts";

export type DrawOn = {
  act: (act: Act) => string | Promise<string>;
  // A web page photographed; none for the Expert.
  addPage?: (asked: PageAsked) => string;
};

const DESCRIPTION = [
  "Draw on the board, freely.",
  "html: HTML or SVG for a screen of the product's real parts (on the device it is used on), a flow, a little scene, a chart, any picture that shows or explains something.",
  "It is shown in a sandbox with no scripts (unless interactive) or network, as tall as its content; the product's look is there as CSS variables (--bg, --surface, --text, --muted, --accent, --line, --radius, --font), and so are the product's own tokens named in your instructions.",
  "Its card is as wide as the sketch needs (480 to 840 px), so a flow with many steps or a comparison may set its own width, up to 790 px (wider is scaled down), without max-width:100%; a small thing stays small.",
  "Draw what the choice is about: a screen way is a collage of the product's real parts (its markup, styles, sample data and words, only the part the choice is about, no browser frame or page chrome) where ways differ in what a person sees,",
  "a logic sketch (a flow, steps in order, what happens when; for a technical way a pipeline, a data model, where the AI sits) where they differ in how it works.",
  "Someone who never saw the chat must understand it at a glance.",
  "Short labels read best, but nothing refuses a long one: the board wraps every word.",
  "A screen holds only its real, final words: never explaining words, a title about the sketch or a caption inside it.",
  "What you want to say about a screen goes in note: the board shows it below the screen as yours. A flow or a diagram explains, so its words stay inside it.",
  "Draw small icons inline as SVG shapes in the product's own icon style: no icon fonts, no linked files, no web addresses.",
  "Never invent a part of the product: draw yourself only a piece that does not exist yet, in its style.",
  "Draw it from the product's tokens and the colours of the real pieces beside it, in the words and behaviour of its kind (a filter like its other filters), never marked as fake.",
  'Mark the one thing the choice is about, new or changed, with data-new="Status filter" (a few words): the board draws your hand-drawn orange line around it with a small tag "New: Status filter". Mark that one thing, not every small change.',
  "Where it shows several times (a chip on every order), give each the same data-new words: each gets the line, one the tag.",
  'A new piece with a colour or token the product lacks is refused. A piece no part is near (a map, a chart) is always data-new="A new kind of part", never a name of its own, and invents no style.',
  'Mark a spot still open with data-open="Delivery time" (a few words, never the question); when its answers are clear, add data-choices="Morning|Evening" (a few short answers, no spaces around =): the team taps one under the drawing and you hear it at once, so do not also ask it.',
  'Make a spot in a sketch clickable with data-say="We go with B" only for a real question to the team (a decision, or something you need to know):',
  "a click sends those words to the team's chat as their own message, like a tapped answer, and you hear it at once.",
  "Write them as the team would say them, a short sentence. It runs no code: the board listens for the click.",
  "Whatever is part of the screen you draw (its buttons, chips, tabs, rows) stays plain picture with no data-say, even when it looks like options: it is not asked, and a click would answer in the chat.",
  "A sketch never holds options as plain boxes to read. Ways are separate drawings, each with its way; ways that are no picture are asked in the chat.",
  "A way still waiting for its pick sends nothing from its picture: only Pick this way is clicked.",
  "Make a screen usable with HTML and CSS alone where it shows how it works: tabs (radio inputs), switches and checkboxes, details, links to #ids to walk a flow of screens.",
  "interactive true: when the answer is more than a tap (how many, which order, sorting, trying something out). Write the control the question needs with inline script, and let the sketch itself change as it is tried (a slider adds reminders, a drag moves a section, a switch turns a part off).",
  "Begin with <div data-control>…</div> for a slider, a picker or any control that is not itself part of the screen: it holds the control alone, and the screen you draw comes after it, outside. Kobble draws the box light blue, so give it no look of your own.",
  "starts: the answer it holds before it is touched, in words, matching what your script first shows.",
  "It must work with a mouse, a finger and the keyboard. Call kobble.answer(words, state) on load and on every change: words say the answer as it would be read (“5 reminders”), state is what your script needs to draw it again; on load start from kobble.state when it is not null.",
  "Draw no send button: Kobble puts Send under the sketch and only that sends. Then `ask` with kind sketch naming it.",
  "way A, B, C or D: a screen or a flow, for ways that differ in what a person sees or in how it works:",
  "one of two to four really different ways, stacked one under the other by the board and picked there with Pick this way (name them in ask too); the others are removed.",
  "technical true marks the ways of how it is built: they are a set of their own, so a pick there never removes the ways a person sees, nor the other way round.",
  "mermaid: how bigger parts connect (flowchart TD, up to 12 boxes).",
  "page: a real web page's photo (url, lookFor).",
  "table: two or three ways compared (ways, points, recommended), only when trade-offs need comparing; then `ask` with shows naming it.",
  "With id the drawing changes in place and its Looks right is cleared.",
].join(" ");

type Args = Record<string, unknown> & {
  kind: "html" | "mermaid" | "page" | "table";
};

const text = (a: Args, name: string): string | undefined => {
  const value = a[name];
  return typeof value === "string" ? value : undefined;
};

function needed(a: Args, name: string): string {
  const value = text(a, name);
  if (!value?.trim())
    throw new Refused(`A ${a.kind} drawing needs its ${name}.`);
  return value;
}

// What an interactive sketch has beside its html: Send shows its starting
// answer before the sketch is touched, whatever its script does.
function controlled(a: Args) {
  const starts = text(a, "starts")?.trim();
  if (!starts)
    throw new Refused(
      "An interactive sketch needs starts: the answer it holds before it is touched, in words (“3 reminders”).",
    );
  return { interactive: true as const, starts };
}

// A drawing in HTML or SVG: a new one, or the same one drawn again.
function htmlAct(a: Args): Act {
  const note = text(a, "note")?.trim();
  const interactive = a["interactive"] === true;
  const drawing = {
    form: "html" as const,
    html: checkHtml(needed(a, "html"), interactive),
    ...(interactive ? controlled(a) : {}),
    ...(note ? { note } : {}),
  };
  const id = text(a, "id");
  const title = text(a, "title");
  if (id) return { act: "redraw", id, ...(title ? { title } : {}), drawing };
  const way = text(a, "way");
  return {
    act: "drawing",
    title: needed(a, "title"),
    drawing,
    ...(way ? { way: way as Way } : {}),
    ...(way && a.technical === true ? { technical: true } : {}),
    ...fromOf(a),
  };
}

// The act a drawing is: a new one, or the same one drawn again.
export function drawAct(a: Args): Act {
  if (a.kind === "html") return htmlAct(a);
  if (a.kind === "table") return tableAct(a);
  const diagram = needed(a, "diagram");
  const id = text(a, "id");
  const title = text(a, "title");
  if (id) return { act: "change", id, ...(title ? { title } : {}), diagram };
  return {
    act: "diagram",
    title: needed(a, "title"),
    diagram,
    ...fromOf(a),
  };
}

function pageOf(a: Args, on: DrawOn): string {
  if (!on.addPage) throw new Refused("A web page is not for you to add.");
  if (a.id)
    throw new Refused(
      "A page is photographed once: take it off (remove) and add it again.",
    );
  const [from, label, group] = ["from", "label", "group"].map((name) =>
    text(a, name),
  );
  return on.addPage({
    url: needed(a, "url"),
    lookFor: needed(a, "lookFor"),
    ...(from ? { from } : {}),
    ...(label ? { label } : {}),
    ...(group ? { group } : {}),
  });
}

const STARTS = z
  .string()
  .max(300)
  .optional()
  .describe("kind html, interactive: the answer it holds untouched, in words.");

export function addDrawTool(server: McpServer, on: DrawOn): void {
  server.registerTool(
    "draw",
    {
      description: DESCRIPTION,
      inputSchema: {
        kind: z.enum(["html", "mermaid", "page", "table"]),
        id: z
          .string()
          .optional()
          .describe("Change this drawing (its id) in place."),
        title: z.string().min(1).max(80).optional().describe("A few words."),
        way: z
          .enum(["A", "B", "C", "D"])
          .optional()
          .describe("kind html: one of a few stacked ways."),
        technical: z
          .boolean()
          .optional()
          .describe(
            "kind html, with a way: true for a technical way (how it is built), picked apart from the ways a person sees.",
          ),
        html: z.string().optional().describe("kind html: the HTML or SVG."),
        interactive: z
          .boolean()
          .optional()
          .describe(
            "kind html: true when its own script makes a control the team tries.",
          ),
        starts: STARTS,
        note: z
          .string()
          .max(300)
          .optional()
          .describe(
            "kind html: your own words about a screen, shown below it. Give it again when you change the drawing.",
          ),
        diagram: z
          .string()
          .optional()
          .describe("kind mermaid: the Mermaid text alone, no ``` around it."),
        url: z
          .url({ protocol: /^https?$/ })
          .max(2000)
          .optional(),
        lookFor: z
          .string()
          .max(200)
          .optional()
          .describe("kind page: what to look at there, in a line."),
        ...TABLE_INPUT,
        ...FROM,
      },
    },
    (args) =>
      toolAnswer(() =>
        args.kind === "page" ? pageOf(args, on) : on.act(drawAct(args)),
      ),
  );
}
