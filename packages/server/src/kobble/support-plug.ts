// Sprocket's plug. Extensions are installed and removed, so they never call
// one another: they meet only at plugs the core defines (docs: Plugs). This
// one is where an extension lets Sprocket hand work on to its kobold: its
// hand-offs (tools Sprocket may use) and a paragraph of what Sprocket should
// know about it. Sprocket hears a plug only while its extension is
// installed; removing the extension takes its hand-offs and its words away,
// and nothing else breaks. An extension may also give Sprocket some of its
// page's buttons to press for the team (support-buttons.ts).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z, type ZodRawShape } from "zod";

import { toolAnswer } from "../mcp.ts";
import { type Button, type Press, pressButtons } from "./support-buttons.ts";
import type { Shown } from "./support-shown.ts";

// What a hand-off did, and where it takes the person (an address in the
// page, /explore/X-3), if anywhere; or the exploration it starts in
// Sprocket's own window (`join`), where the person plans it with Doodle
// without leaving the page they are on.
// A hand-off that made something worth a card under Sprocket's answer says
// so (`shown`, support-shown.ts).
export type Done = {
  said: string;
  to?: string;
  join?: string;
  shown?: Shown;
};

export type HandOff = {
  name: string;
  description: string;
  input: ZodRawShape;
  run: (args: unknown) => Done | Promise<Done>;
};

export type SupportPlug = {
  // The extension it comes with, by id: heard only while that one is on.
  extension: string;
  // The pages of it Sprocket may take the person to.
  pages: string[];
  // What Sprocket knows about it: its page, its kobold, when to hand on.
  guide: string;
  handOffs: HandOff[];
  // The page's buttons Sprocket may press for the team (decision 0073).
  buttons?: Button[];
};

// A hand-off with its input checked and typed.
export function handOff<Shape extends ZodRawShape>(made: {
  name: string;
  description: string;
  input?: Shape;
  run: (args: z.infer<z.ZodObject<Shape>>) => Done | Promise<Done>;
}): HandOff {
  const input = made.input ?? ({} as Shape);
  return {
    name: made.name,
    description: made.description,
    input,
    run: (args) => made.run(z.object(input).parse(args)),
  };
}

// The installed extensions' hand-offs, as Sprocket's tools; each that takes
// the person somewhere moves the page there, and one that starts work in
// Sprocket's window brings its kobold into it.
export function plugInto(
  server: McpServer,
  plugs: SupportPlug[],
  on: {
    go: (to: string) => void;
    join?: (exploration: string) => void;
    press?: Press;
    shown?: (shown: Shown) => void;
  },
): void {
  const { go, press } = on;
  const join = on.join ?? (() => undefined);
  const show = on.shown ?? (() => undefined);
  if (press)
    pressButtons(
      server,
      plugs.flatMap((plug) => plug.buttons ?? []),
      press,
      go,
      show,
    );
  for (const hand of plugs.flatMap((plug) => plug.handOffs))
    server.registerTool(
      hand.name,
      { description: hand.description, inputSchema: hand.input },
      (args: unknown) =>
        toolAnswer(async () => {
          const done = await hand.run(args);
          if (done.shown) show(done.shown);
          if (done.join) {
            join(done.join);
            return `${done.said} It goes on in your window: say nothing more, Doodle talks with them now.`;
          }
          if (!done.to) return done.said;
          go(done.to);
          return `${done.said} They are now at ${done.to}.`;
        }),
    );
}

// What the installed extensions let Sprocket do, for its instructions.
export function plugsGuide(plugs: SupportPlug[]): string {
  if (plugs.length === 0)
    return "## What the installed extensions let you do\n\nNothing beyond Kobble's own pages: no extension that hands work on is installed.";
  return `## What the installed extensions let you do\n\n${plugs.map((plug) => plug.guide.trim()).join("\n\n")}`;
}
