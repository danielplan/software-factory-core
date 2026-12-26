// The phone for one of the builder's turns that tries a phone app: given when
// this computer can run it now, and said on the card's page when the app was
// only tried in the browser.

import { resolve } from "node:path";

import type { Part, Mcp } from "@software-factory/core";

import { writePhoneMark } from "../builder/page-file.ts";
import { runsFolderOf } from "../builder/run-folder.ts";
import { needsOwnBuild } from "../try-it/expo-go.ts";
import type { BrowserOnly } from "../../../page-view.ts";
import { startPhoneTool } from "./agent-tool.ts";
import { sdkFolder, thisComputer } from "./computer.ts";
import { type Control, mobileControl } from "./control.ts";
import type { App } from "./device.ts";
import type { Phones } from "./phones.ts";

// The copy's phone app, or why no simulator can open it.
export type PhoneNeed = App | { why: "own-build" };

// The phone app among the products a step started; none for any other.
export function phoneAppOf(
  root: string,
  parts: Part[],
  started: { id: string; address: string }[],
): PhoneNeed | null {
  for (const part of parts) {
    if (part.phone !== "expo-go") continue;
    const running = started.find((one) => one.id === part.id);
    if (!running) continue;
    if (needsOwnBuild(resolve(root, part.folder ?? ".")))
      return { why: "own-build" };
    const portOf = (address: string) => Number(new URL(address).port);
    return {
      port: portOf(running.address),
      ports: started.map((one) => portOf(one.address)),
    };
  }
  return null;
}

export type TurnPhone = {
  mcp: Mcp | null;
  // Before the turn's work is committed: the page says when it was tried in
  // the browser only.
  note: () => void;
  close: () => Promise<void>;
};

const NONE: TurnPhone = {
  mcp: null,
  note: () => {},
  close: () => Promise.resolve(),
};

export async function turnPhone(asked: {
  phones: Phones | undefined;
  need: PhoneNeed | undefined;
  copy: string;
  card: number;
  onActivity: (line: string) => void;
  control?: () => Promise<Control>;
}): Promise<TurnPhone> {
  const { phones, need, copy, card } = asked;
  if (!phones || !need) return NONE;
  const mark = (why: BrowserOnly) => {
    writePhoneMark(copy, card, why);
  };
  const without = (why: BrowserOnly) => ({
    ...NONE,
    note: () => {
      mark(why);
    },
  });
  if ("why" in need) return without(need.why);
  const usable = phones.usable();
  if ("why" in usable) return without(usable.why);
  const tool = await startPhoneTool({
    phones,
    platform: usable.platform,
    app: need,
    runFolder: runsFolderOf(copy),
    card,
    control:
      asked.control ?? (() => mobileControl(sdkFolder(thisComputer()))),
    onActivity: asked.onActivity,
  });
  return {
    mcp: tool.mcp,
    note: () => {
      if (tool.failed()) mark("setup");
    },
    close: tool.close,
  };
}
