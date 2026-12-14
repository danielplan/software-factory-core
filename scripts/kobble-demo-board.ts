// The stand-in board of Kobble's server as a product (packages/server's
// product.json, `standIns`): the demo project gets a board kept on this
// computer (the "This computer" add-on, the real one) with a few cards in
// In progress, each paused for a different reason, so a flow behind a
// paused card (the build page's words, Carry on now) can be clicked
// through. Run by kobble-demo-server.mjs, with the demo project's folder,
// only when KOBBLE_STAND_IN_BOARD is set; never for the owner's own app.
//
// The cards are taken by another computer's builder, so this factory leaves
// them be and never starts a Claude session on them. Their pauses end a few
// hours from now (when the demo server starts), so they still wait when the
// page is opened.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

import { STAGE_COLUMNS } from "../packages/server/src/connect/stages.ts";
import { withBuilder } from "../packages/server/src/extensions/factory/builder/claim.ts";
import {
  markComment,
  type PauseReason,
  pausedComment,
} from "../packages/server/src/extensions/factory/builder/protocol.ts";

const project = process.argv[2];
if (!project) throw new Error("Say the demo project's folder.");

const HOUR = 60 * 60 * 1000;
const NOW = Date.now();
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString();
const ahead = (hours: number) => new Date(NOW + hours * HOUR);

// The home of the code on this computer, as the add-on makes it
// (extensions/local/home.ts): a bare repository inside the project's git
// folder, which is the project's origin.
const home = join(project, ".git", "kobble-home.git");
const git = (...args: string[]) =>
  spawnSync("git", args, { cwd: project, stdio: "ignore" });
git("init", "--quiet", "--bare", "--initial-branch=main", home);
git("remote", "add", "origin", home);
git("push", "--quiet", "origin", "main");
git("remote", "set-head", "origin", "main");
git("branch", "--quiet", "--set-upstream-to=origin/main");

const factory = join(project, "factory");
// The demo company as it is, with its tracker now on this computer.
const company = join(factory, "factory.json");
writeFileSync(
  company,
  `${JSON.stringify(
    {
      ...(JSON.parse(readFileSync(company, "utf8")) as object),
      tracker: "local",
    },
    null,
    2,
  )}\n`,
);
// The factory's stages as the add-on names its columns (local/index.ts).
const STAGES = Object.fromEntries(
  Object.entries(STAGE_COLUMNS).map(([stage, { title }]) => [stage, title]),
);
writeFileSync(
  join(factory, "board.json"),
  `${JSON.stringify({ local: { home, label: "*", stages: STAGES } }, null, 2)}\n`,
);

// One card in In progress that waits for its pause to end. `reason` none:
// a pause written before the reason was kept.
const WORDS: Record<PauseReason, string> = {
  "usage-limit":
    "Claude's usage limit is reached. The card carries on by itself when it resets.",
  "github-slow":
    "GitHub didn't answer in time. The card carries on by itself in a moment.",
  "github-limit":
    "GitHub's hourly limit is used up. The card carries on by itself when it resets.",
};
const OTHER_COMPUTER = "the-other-computer";
const store = new KobbleStore(factory);
const cards: { title: string; reason: PauseReason | null; hours: number }[] = [
  {
    title: "Show the delivery date in the basket",
    reason: "usage-limit",
    hours: 3,
  },
  { title: "Let a shopper save a wish list", reason: "github-slow", hours: 1 },
  { title: "Round prices to the cent", reason: "github-limit", hours: 2 },
  { title: "Fix the stock count after a return", reason: null, hours: 3 },
];
cards.forEach((card, index) => {
  const number = index + 1;
  const person = "acme-owner";
  const said = (body: string, at: string) => ({ author: person, body, at });
  store.put("cards", {
    id: String(number),
    number,
    title: card.title,
    body: "A made-up card for trying the build page.",
    stage: "doing",
    labels: [],
    closed: false,
    onBoard: true,
    waitsFor: [],
    comments: [
      said(
        markComment(
          withBuilder("The builder started on this card.", OTHER_COMPUTER),
          "started",
        ),
        ago(5),
      ),
      said(
        pausedComment(
          card.reason
            ? WORDS[card.reason]
            : "The card waits and carries on by itself.",
          ahead(card.hours),
          card.reason ?? undefined,
        ),
        ago(0.2),
      ),
    ],
    at: ago(6),
  });
});
