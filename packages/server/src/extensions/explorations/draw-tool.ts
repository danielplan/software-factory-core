// Doodle's `draw` tool: everything it puts on the board as a picture, in one
// tool. A drawing in HTML or SVG, drawn freely (drawing-html.ts says what it
// may hold); a Mermaid diagram of how bigger parts connect; a real web page,
// photographed. With an id it is changed in place, never added twice.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { Act } from "./board-acts.ts";
import { checkHtml } from "./drawing-html.ts";
import { FROM, fromOf } from "./from-input.ts";
import type { PageAsked } from "./page-tool.ts";

export type DrawOn = {
  act: (act: Act) => string;
  // A web page photographed; none for the Expert.
  addPage?: (asked: PageAsked) => string;
};

const DESCRIPTION = [
  "Draw on the board, freely.",
  "html: HTML or SVG for a screen inspired by the product (on the device it is used on), a flow, a little scene, a chart, any picture that shows or explains something.",
  "It is shown in a sandbox with no scripts or network, sized to its content; the product's look is there as CSS variables (--bg, --surface, --text, --muted, --accent, --line, --radius, --font).",
  "Words are short labels, never sentences.",
  'Mark a spot still open with data-open="Delivery time" (a few words, never the question).',
  "mermaid: how bigger parts connect (flowchart TD, up to 12 boxes).",
  "page: a real web page's photo (url, lookFor).",
  "With id the drawing changes in place and its Looks right is cleared.",
].join(" ");

type Args = {
  kind: "html" | "mermaid" | "page";
  id?: string | undefined;
  title?: string | undefined;
  html?: string | undefined;
  diagram?: string | undefined;
  url?: string | undefined;
  lookFor?: string | undefined;
} & Record<string, unknown>;

function needed(value: string | undefined, name: string, kind: string): string {
  if (!value?.trim()) throw new Refused(`A ${kind} drawing needs its ${name}.`);
  return value;
}

// The act a drawing is: a new one, or the same one drawn again.
export function drawAct(a: Args): Act {
  if (a.kind === "html") {
    const drawing = {
      form: "html" as const,
      html: checkHtml(needed(a.html, "html", "html")),
    };
    if (a.id)
      return {
        act: "redraw",
        id: a.id,
        ...(a.title ? { title: a.title } : {}),
        drawing,
      };
    return {
      act: "drawing",
      title: needed(a.title, "title", "html"),
      drawing,
      ...fromOf(a),
    };
  }
  const diagram = needed(a.diagram, "diagram", "mermaid");
  if (a.id)
    return {
      act: "change",
      id: a.id,
      ...(a.title ? { title: a.title } : {}),
      diagram,
    };
  return {
    act: "diagram",
    title: needed(a.title, "title", "mermaid"),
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
  const url = needed(a.url, "url", "page");
  return on.addPage({
    url,
    lookFor: needed(a.lookFor, "lookFor", "page"),
    ...(typeof a.from === "string" ? { from: a.from } : {}),
    ...(typeof a.label === "string" ? { label: a.label } : {}),
    ...(typeof a.group === "string" ? { group: a.group } : {}),
  });
}

export function addDrawTool(server: McpServer, on: DrawOn): void {
  server.registerTool(
    "draw",
    {
      description: DESCRIPTION,
      inputSchema: {
        kind: z.enum(["html", "mermaid", "page"]),
        id: z
          .string()
          .optional()
          .describe("Change this drawing (its id) in place."),
        title: z.string().min(1).max(80).optional().describe("A few words."),
        html: z.string().optional().describe("kind html: the HTML or SVG."),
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
        ...FROM,
      },
    },
    (args) =>
      toolAnswer(() =>
        args.kind === "page" ? pageOf(args, on) : on.act(drawAct(args)),
      ),
  );
}
