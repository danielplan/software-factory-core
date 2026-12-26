// "The phone": the tool an agent that tries a phone app has beside its
// browser. The simulator starts on the first call and closes with the step.
// Its description is all the agent reads about it.

import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Mcp } from "@software-factory/core";
import { z } from "zod";

import { localMcp } from "../../../local-mcp.ts";
import type { Platform } from "./computer.ts";
import type { Control } from "./control.ts";
import type { App } from "./device.ts";
import type { Phones, Session } from "./phones.ts";

const WAIT_MS = 4 * 60_000;

export type ToolAsked = {
  phones: Phones;
  platform: Platform;
  app: App;
  // Where its pictures go, and what their names begin with.
  runFolder: string;
  card: number;
  control: () => Promise<Control>;
  // Said on the card.
  onActivity: (line: string) => void;
  waitMs?: number;
};

export type PhoneTool = {
  mcp: Mcp;
  // Why the simulator did not start, when it was tried and did not.
  failed: () => boolean;
  close: () => Promise<void>;
};

const ABOUT: Record<Platform, string> = {
  android:
    "This computer has the Android simulator, not the iPhone's: what only an iPhone shows stays open, saying so.",
  ios: "This computer has the iPhone simulator.",
};

const describe = (platform: Platform) =>
  [
    "The card's phone app on a phone simulator, opened from your copy; it reaches only your copy.",
    "Use it when the change can be seen on a phone (layout, keyboard, scrolling, colours, the app opening); for a changed word the browser is enough.",
    ABOUT[platform],
    "What no simulator shows (the camera, notifications from outside, how it feels) stays open for a person's own phone.",
    "Coordinates are the screen's pixels, as `screen` gives them.",
  ].join(" ");

const text = (words: string, isError = false): CallToolResult => ({
  content: [{ type: "text", text: words }],
  ...(isError ? { isError: true } : {}),
});

// The one simulator of the step: opened when first needed, and again after a
// person had it.
function sessionOf(asked: ToolAsked) {
  let session: Session | null = null;
  let control: Control | null = null;
  let failed = false;
  let over = false;
  const open = async (): Promise<Session | null> => {
    if (session?.alive()) return session;
    const until = Date.now() + (asked.waitMs ?? WAIT_MS);
    try {
      session = await asked.phones.open({
        platform: asked.platform,
        app: asked.app,
        person: false,
        onWait: () => {
          asked.onActivity(
            "Waiting for the phone simulator: it is in use on this computer",
          );
        },
        onStart: () => {
          asked.onActivity("Opening the app on the phone simulator");
        },
        cancelled: () => over || Date.now() > until,
      });
    } catch (error) {
      failed = true;
      throw error;
    }
    return session;
  };
  return {
    // One tool call on the running phone.
    call: async (
      name: string,
      args: Record<string, unknown>,
    ): Promise<CallToolResult> => {
      try {
        const now = await open();
        if (!now)
          return text("The simulator is still in use. Call again later.", true);
        control ??= await asked.control();
        return await control.call(name, { device: now.device.id, ...args });
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        return text(
          `The phone did not work: ${why}\nTry the app in the browser, and leave open what only a phone shows.`,
          true,
        );
      }
    },
    restart: async () => {
      if (session?.alive()) await session.device.open();
    },
    failed: () => failed,
    close: async () => {
      over = true;
      await control?.close().catch(() => {});
      await session?.close();
    },
  };
}

type Phone = ReturnType<typeof sessionOf>;

const point = { x: z.number(), y: z.number() };

function looking(server: McpServer, phone: Phone, asked: ToolAsked): void {
  server.registerTool(
    "open",
    {
      description: `${describe(asked.platform)} \`open\` starts it (or starts the app over) and says what is on screen; it can take a minute or two.`,
      inputSchema: {},
    },
    async () => {
      await phone.restart();
      return phone.call("mobile_list_elements_on_screen", {});
    },
  );
  server.registerTool(
    "screen",
    { description: "What is on the phone's screen, element by element." },
    () => phone.call("mobile_list_elements_on_screen", {}),
  );
  server.registerTool(
    "screenshot",
    {
      description:
        "A picture of the phone's screen. With `name`, also saved in the card's run folder; the answer says the file, to put on the card's page.",
      inputSchema: {
        name: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .optional(),
      },
    },
    async ({ name }) => {
      const shown = await phone.call("mobile_take_screenshot", {});
      if (!name || shown.isError) return shown;
      const file = join(
        asked.runFolder,
        `issue-${String(asked.card)}-phone-${name}.png`,
      );
      mkdirSync(asked.runFolder, { recursive: true });
      const saved = await phone.call("mobile_save_screenshot", {
        saveTo: file,
      });
      return saved.isError
        ? saved
        : { content: [...shown.content, ...text(`Saved: ${file}`).content] };
    },
  );
}

function acting(server: McpServer, phone: Phone): void {
  server.registerTool(
    "tap",
    { description: "Taps the screen at a point.", inputSchema: point },
    (at) => phone.call("mobile_click_on_screen_at_coordinates", at),
  );
  server.registerTool(
    "type",
    {
      description: "Types into the focused field; `enter` presses enter after.",
      inputSchema: { text: z.string(), enter: z.boolean().optional() },
    },
    (args) =>
      phone.call("mobile_type_keys", {
        text: args.text,
        submit: args.enter === true,
      }),
  );
  server.registerTool(
    "swipe",
    {
      description:
        "Swipes the way a finger moves (up scrolls down), from a point when given.",
      inputSchema: {
        direction: z.enum(["up", "down", "left", "right"]),
        x: z.number().optional(),
        y: z.number().optional(),
      },
    },
    (args) =>
      phone.call("mobile_swipe_on_screen", {
        direction: args.direction,
        ...(args.x === undefined || args.y === undefined
          ? {}
          : { x: args.x, y: args.y }),
      }),
  );
  server.registerTool(
    "back",
    { description: "The phone's back button (also shuts the keyboard)." },
    () => phone.call("mobile_press_button", { button: "BACK" }),
  );
}

export async function startPhoneTool(asked: ToolAsked): Promise<PhoneTool> {
  const phone = sessionOf(asked);
  const server = await localMcp("phone", () => {
    const tools = new McpServer({ name: "phone", version: "1.0.0" });
    looking(tools, phone, asked);
    acting(tools, phone);
    return tools;
  });
  return {
    mcp: server.mcp,
    failed: phone.failed,
    close: async () => {
      await phone.close();
      await server.close();
    },
  };
}
