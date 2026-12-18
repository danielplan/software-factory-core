// Doodle's `prototype` tool: the one tool for the prototype's copy. Doodle
// builds in its own turn, with its own Edit, Write and Bash in the copy; this
// tool makes the copy and says where it is (`start`), adds another way to
// compare (`variant`) and keeps the one the team picked (`keep`). When Doodle
// is done, the factory commits and checks what it built.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";
import { Refused } from "../../refused.ts";
import type { VariantWay } from "./deeper.ts";
import type { StartAsked } from "./makers.ts";
import type { MomentsAsked } from "./moments.ts";

// What the tool does, each answering with where to build and what to do
// next.
export type PrototypeTool = {
  start: (asked: StartAsked) => Promise<string>;
  variant: (prototype: string, way: VariantWay) => Promise<string>;
  keep: (prototype: string, keep: string) => Promise<string>;
  address: (prototype: string, address: string) => string;
  moments: (prototype: string, asked: MomentsAsked) => string;
  // The factory opens every state in a fresh browser: what it saw.
  check: (prototype: string) => Promise<string>;
  // The prototype's made-up data switched to a data set.
  situation: (prototype: string, situation: string) => Promise<string>;
};

const page = z
  .string()
  .regex(/^[/#?]/)
  .describe(
    "The page the change is on, where the prototype opens: a path (/orders) or a page of an app that keeps its pages after # (#build).",
  );

const input = {
  action: z
    .enum([
      "start",
      "variant",
      "keep",
      "address",
      "states",
      "check",
      "situation",
    ])
    .describe(
      [
        "start: the copy of the code to build in, ready and running (a new prototype, or one that is there, again).",
        "variant: another way to compare, in the same copy.",
        "keep: the team picked one variant; it is the baseline and the others go.",
        "address: you found the prototype running at an address its card does not know (or a start left it with none): the card opens there.",
        "Only a local address (127.0.0.1 or localhost) served by a program running from the prototype's own folder is accepted; anything else is refused, with why.",
        "states: the feature's states for the team: `moments`, each a name and the address in the prototype that opens exactly that moment (usually 3 to 7),",
        "and `data`, the made-up data sets this feature looks different with, only when it does. Set them again, whole, whenever the change moves or adds a screen.",
        "Also `screens`, every screen the plan names; each has a moment that shows it (`screen` on the moment) or is in `leftOut` with why not: the factory refuses the states while one has neither.",
        "check: the factory opens every state in a fresh browser, one picture of each,",
        "and tells you what does not open, what looks the same as another, and what changes when opened again;",
        "read the pictures it names and compare each with its name.",
        "Call it before you say the prototype is ready, and again after every fix.",
        "situation: switch the prototype's made-up data to a data set (`situation`: its key), as the team's switch does; never run the project's reset command yourself, it stops the prototype's servers.",
      ].join(" "),
    ),
  choice: z
    .string()
    .optional()
    .describe("start, new: the choice's id (choice-1); or give way instead."),
  way: z
    .object({
      name: z.string().min(1).describe("A short name for the way."),
      difference: z.string().min(1).describe("What it is, complete."),
    })
    .optional()
    .describe(
      "start, new: the one obvious way, when there is no choice to make.",
    ),
  options: z
    .array(z.string())
    .optional()
    .describe("start, new: the options' letters (A, B …); none: all of them."),
  basedOn: z
    .array(z.string())
    .optional()
    .describe(
      "start, variant: the ids of the things on the board it is built from (a drawing: drawing-1; an idea: idea; a choice: choice-1), an arrow from each to the prototype, drawn at once. Give every one it is built from; a choice given as `choice` has its arrow already.",
    ),
  prototype: z
    .string()
    .optional()
    .describe(
      "start, again; variant; keep; states: the prototype's letter (A, A2 …). Start it again before every change you build on one that is there.",
    ),
  change: z
    .string()
    .optional()
    .describe(
      "start, again: what the team asked, in their words (kept with the prototype's versions).",
    ),
  variant: z
    .string()
    .regex(/^[A-Z]$/)
    .optional()
    .describe(
      "start, again: the variant's letter when the change is for that variant alone.",
    ),
  bigger: z
    .boolean()
    .optional()
    .describe(
      "start, again: true for a bigger change (a new screen, layout or step).",
    ),
  opens: page.optional(),
  states: z
    .array(z.string().min(1).max(30))
    .max(8)
    .optional()
    .describe(
      "start: the made-up data sets worth showing for this feature (empty, busy …), short lowercase names, only when it looks different with them. The feature's own states are set with action `states`.",
    ),
  moments: z
    .array(
      z.object({
        name: z
          .string()
          .min(1)
          .max(40)
          .describe("The moment, in the team's words: First screen, dark."),
        opens: page.describe(
          "Where it opens in the prototype, with whatever the way in needs: /start?as=draft&state=dark.",
        ),
        screen: z
          .string()
          .min(1)
          .max(60)
          .optional()
          .describe(
            "The screen of the plan this moment shows, as in `screens`.",
          ),
        data: z
          .string()
          .min(1)
          .max(60)
          .optional()
          .describe(
            "The data set (its key) this moment opens with, when it is not the one the prototype shows now; picking the moment brings it back.",
          ),
      }),
    )
    .max(8)
    .optional()
    .describe(
      "states: every moment in using this feature that looks or behaves differently, in the order a person meets them; the first is how the prototype opens.",
    ),
  data: z
    .array(z.string())
    .optional()
    .describe(
      "states: the keys of the made-up data sets (empty, busy …) this feature looks different with, as a list or a dashboard does; none (an empty list) for a feature no data changes.",
    ),
  screens: z
    .array(z.string().min(1).max(60))
    .max(12)
    .optional()
    .describe(
      "states: every screen the plan names, in its words (the plan's UI/UX lines): none is left without a state or a reason.",
    ),
  leftOut: z
    .array(
      z.object({
        screen: z.string().min(1).max(60),
        why: z
          .string()
          .min(1)
          .max(200)
          .describe("Why this screen has no state, in a sentence."),
      }),
    )
    .max(12)
    .optional()
    .describe(
      "states: the screens that have no moment, each with why not; it is said on the prototype for the team.",
    ),
  situation: z
    .string()
    .optional()
    .describe("situation: the key of the data set to switch to."),
  name: z.string().optional().describe("variant: a few words."),
  difference: z
    .string()
    .optional()
    .describe("variant: how it differs, complete."),
  keep: z.string().optional().describe("keep: the variant's letter."),
  address: z
    .string()
    .optional()
    .describe("address: where it runs, http://127.0.0.1:5173."),
};

type Args = z.infer<z.ZodObject<typeof input>>;

// What `start` is asked, from the tool's arguments: a choice or one way
// (new), or the prototype (again); exactly one of them.
export function startOf(args: Args): StartAsked {
  const given = [args.choice, args.way, args.prototype].filter(Boolean);
  if (given.length !== 1)
    throw new Refused(
      "Give the choice, the one way (way), or the prototype to work on again: exactly one.",
    );
  return {
    ...(args.choice ? { from: args.choice } : {}),
    ...(args.way ? { from: args.way } : {}),
    ...(args.prototype ? { prototype: args.prototype } : {}),
    options: args.options ?? [],
    ...(args.basedOn ? { basedOn: args.basedOn } : {}),
    ...(args.opens ? { opens: args.opens } : {}),
    ...(args.states ? { states: args.states } : {}),
    ...(args.change ? { change: args.change } : {}),
    ...(args.variant ? { variant: args.variant } : {}),
    ...(args.bigger ? { bigger: true } : {}),
  };
}

function needed(value: string | undefined, what: string): string {
  if (!value) throw new Refused(`Give ${what}.`);
  return value;
}

export function addPrototypeTool(server: McpServer, tool: PrototypeTool): void {
  server.registerTool(
    "prototype",
    {
      description: [
        "The prototype's copy of the code: you build the prototype yourself, in your own turn, with Edit, Write and Bash in that copy only.",
        "A prototype costs time and money, so start one only after a direction is picked (and the team said yes to trying it) or when the team asks for one; open up with drawings first.",
        "`start` makes the copy (on the board at once, with an arrow from each thing in `basedOn`, such as the drawing it makes real) and answers with its folder and where it runs; then build there, and say in a line what you made when you are done.",
        "Hi-fi sketches are built here too: when the exact look is what is being decided, make that screen in the prototype with the product's real components; rough ideas stay drawings.",
        "`variant` only for a detail that needs trying in the real product, not to compare ways (those are drawings); `keep` when the team picked one.",
      ].join(" "),
      inputSchema: input,
    },
    (args) => toolAnswer(() => act(tool, args)),
  );
}

// What one call of the tool does, by its action.
function act(tool: PrototypeTool, args: Args): Promise<string> {
  const prototype = () => needed(args.prototype, "the prototype");
  switch (args.action) {
    case "start":
      return tool.start(startOf(args));
    case "variant":
      return tool.variant(prototype(), {
        name: needed(args.name, "the variant's name"),
        difference: needed(args.difference, "how the variant differs"),
        ...(args.basedOn ? { basedOn: args.basedOn } : {}),
      });
    case "address":
      return Promise.resolve(
        tool.address(prototype(), needed(args.address, "the address")),
      );
    case "states":
      return Promise.resolve(tool.moments(prototype(), momentsOf(args)));
    case "check":
      return tool.check(prototype());
    case "situation":
      return tool.situation(
        prototype(),
        needed(args.situation, "the data set's key"),
      );
    case "keep":
      return tool.keep(prototype(), needed(args.keep, "the variant to keep"));
  }
}

// What `states` is asked: the moments, the data sets, the plan's screens.
function momentsOf(args: Args): MomentsAsked {
  return {
    ...(args.moments ? { moments: args.moments } : {}),
    ...(args.data ? { data: args.data } : {}),
    ...(args.screens ? { screens: args.screens } : {}),
    ...(args.leftOut ? { leftOut: args.leftOut } : {}),
  };
}
