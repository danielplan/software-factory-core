// The page's buttons Sprocket may press for the team (decision 0073). A
// button is a route of the server's, the one the page's own button calls:
// Sprocket presses the same code, with the same checks and refusals, never
// a second way to do it. Kobble's own buttons are Sprocket's (support-
// tools.ts); an extension's come with its plug (support-plug.ts) and leave
// with it. A button that is hard to undo, or reaches outside Kobble, is
// pressed only once the team said yes to the exact action Sprocket said back.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z, type ZodRawShape } from "zod";

import { toolAnswer } from "../mcp.ts";
import type { Shown } from "./support-shown.ts";

// Presses a route of the server's ("POST /api/work/pause") with a body, at
// an address when the route reads one (/api/parts/web/restart); answers
// what the route answers, or refuses as it does.
export type Press = (
  route: string,
  body?: unknown,
  path?: string,
) => Promise<unknown>;

export type Button = {
  name: string;
  description: string;
  route: string;
  input: ZodRawShape;
  // The body the route reads, from the tool's input.
  body: (args: Record<string, unknown>) => unknown;
  // The address, when the route reads one.
  path?: (args: Record<string, unknown>) => string;
  // Asked first: pressed only after a yes to the exact action.
  asks: boolean;
  // What Sprocket says it did, from the route's answer.
  did: (answer: unknown, args: Record<string, unknown>) => string;
  // Where the person is taken after, if anywhere.
  to?: string;
  // The card shown under Sprocket's answer, when this is something worth
  // one (support-shown.ts); looked up after the press worked.
  shown?: (
    answer: unknown,
    args: Record<string, unknown>,
  ) => Promise<Shown | null> | Shown | null;
};

export const ASK =
  " Hard to undo: say back exactly what you will do, to which card or part, and press it only once they said yes to that; one yes is one press.";
const TELL = " Easy to undo: say what you do as you do it.";

export function button<Shape extends ZodRawShape>(made: {
  name: string;
  description: string;
  route: string;
  input?: Shape;
  body?: (args: z.infer<z.ZodObject<Shape>>) => unknown;
  path?: (args: z.infer<z.ZodObject<Shape>>) => string;
  asks: boolean;
  did: (answer: unknown, args: z.infer<z.ZodObject<Shape>>) => string;
  to?: string;
  shown?: (
    answer: unknown,
    args: z.infer<z.ZodObject<Shape>>,
  ) => Promise<Shown | null> | Shown | null;
}): Button {
  const input = made.input ?? ({} as Shape);
  const typed = (args: Record<string, unknown>) => z.object(input).parse(args);
  const { path, shown } = made;
  return {
    name: made.name,
    description: `${made.description}${made.asks ? ASK : TELL}`,
    route: made.route,
    input,
    body: (args) => (made.body ? made.body(typed(args)) : typed(args)),
    ...(path ? { path: (args) => path(typed(args)) } : {}),
    asks: made.asks,
    did: (answer, args) => made.did(answer, typed(args)),
    ...(made.to ? { to: made.to } : {}),
    ...(shown ? { shown: (answer, args) => shown(answer, typed(args)) } : {}),
  };
}

// The buttons, as Sprocket's tools: each presses its route, says what it
// did, shows its card if it has one, and takes the person where it says.
export function pressButtons(
  server: McpServer,
  buttons: Button[],
  press: Press,
  go: (to: string) => void,
  show: (shown: Shown) => void = () => undefined,
): void {
  for (const one of buttons)
    server.registerTool(
      one.name,
      { description: one.description, inputSchema: one.input },
      (args: Record<string, unknown>) =>
        toolAnswer(async () => {
          const answer = await press(
            one.route,
            one.body(args),
            one.path?.(args),
          );
          const said = one.did(answer, args);
          const card = await one.shown?.(answer, args);
          if (card) show(card);
          if (!one.to) return said;
          go(one.to);
          return `${said} They are now at ${one.to}.`;
        }),
    );
}

// A card's number, as every card button takes it.
export const cardNumber = z
  .number()
  .int()
  .positive()
  .describe("The card's number.");

export const card = (n: number) => `#${String(n)}`;
