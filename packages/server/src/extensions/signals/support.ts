// Signals' plug into Sprocket: the new signals, one handed on to the
// builder (a card on the board) or to Doodle (an exploration), and the
// page's buttons it may press: Dismiss, and Go through them (sorting). It offers
// only the kobolds whose extension is installed. Heard only while Signals is
// installed.

import type { HandOffState, KobbleStore } from "@software-factory/core";
import { z } from "zod";

import type { Cards } from "../../cards/cards.ts";
import type { ReadyCheck } from "../../cards/readiness.ts";
import { button } from "../../kobble/support-buttons.ts";
import { handOff, type SupportPlug } from "../../kobble/support-plug.ts";
import { detailOf } from "../../kobble/support-shown.ts";
import type { IdeasPlug } from "../../plugs/ideas.ts";
import { Refused } from "../../refused.ts";
import { freshSignal } from "./actions.ts";
import { overtakenAsked } from "../../cards/overtaken.ts";
import { goingWith, sendToBuilder, sendToExplore } from "./send.ts";
import type { Sorter } from "./sorter.ts";

const GUIDE = `**Signals** (\`/signals\`): what came in from the live app and from people (bugs, feature requests, feedback). A new one they want dealt with (\`list_new_signals\`): to the builder when it is a fix, to Doodle when it needs thinking through; say which, and once they agree, \`send_signal\`. One that needs nothing: \`dismiss_signal\`. Many new ones: \`sort_signals\` (Go through them) groups them into things to deal with.`;

export function signalsPlug(on: {
  store: () => KobbleStore;
  // Sieve's tickets: a signal on one sends the ticket.
  sorter: Sorter;
  cards: () => Cards;
  // Holds what only Kobble can fix before it goes to To do.
  ready?: ReadyCheck;
  isOn: (extension: string) => boolean;
  // Explorations' plug: Doodle, while it is installed.
  ideas: () => IdeasPlug | null;
  changed: (what: string) => void;
  // Shows a card just made on the Factory page at once (the Factory's plug).
  placed: (number: number) => Promise<void>;
}): SupportPlug {
  const ideas = on.ideas();
  const to = [
    ...(on.isOn("factory") ? (["builder"] as const) : []),
    ...(ideas ? (["doodle"] as const) : []),
  ];
  return {
    extension: "signals",
    pages: ["signals"],
    guide: GUIDE,
    handOffs: [
      listNewSignals(on.store),
      ...(to.length === 0 ? [] : [sendSignal(on, to)]),
    ],
    buttons: SIGNAL_BUTTONS,
  };
}

// A new signal handed on to the builder or to Doodle.
function sendSignal(
  on: Parameters<typeof signalsPlug>[0],
  to: ("builder" | "doodle")[],
) {
  const ideas = on.ideas();
  return handOff({
    name: "send_signal",
    description: `Hands a new signal on (${to.join(" or ")}): the builder makes it a card to fix, Doodle an exploration to think through; takes the person there. Only once they agreed.`,
    input: {
      id: z.string().describe("The signal's id, from list_new_signals."),
      to: z.enum(["builder", "doodle"]),
    },
    run: async ({ id, to: kobold }) => {
      if (!to.includes(kobold))
        throw new Refused(
          `${kobold === "builder" ? "The Factory" : "Explorations"} is not installed: take them to the Marketplace (/extensions) to install it.`,
        );
      if (kobold === "builder") {
        const signal = freshSignal(on.store(), id);
        const going = goingWith(on.sorter, id);
        return {
          said: onItsWay(going),
          to: "/factory",
          handing: {
            detail: detailOf(signal.title ?? signal.text),
            run: () => fixedFor(on, id, going.along),
          },
        };
      }
      const { exploration } = sendToExplore(
        { store: on.store(), sorter: on.sorter, ideas },
        id,
      );
      on.changed("signals");
      on.changed("explorations");
      return {
        said: "Handed to Doodle.",
        to: ideas?.address(exploration.id) ?? "/planning",
      };
    },
  });
}

// What Sprocket is told as a signal leaves for the builder.
function onItsWay({ along, card }: ReturnType<typeof goingWith>): string {
  return [
    "On its way to the builder. A card under your answer says how it goes: say you're handing it to Bolt now, and nothing about whether it worked.",
    ...(along.length > 0
      ? [
          `Its ticket also holds ${along.join(", ")}, which goes along: say so, and don't offer to send it.`,
        ]
      : []),
    ...(card === null
      ? []
      : [
          `Sieve found the open card #${String(card)} about the same, so it is added to that card, which stays where it is on the board: say that, and never that it is in To do or that Bolt will build it.`,
        ]),
  ].join(" ");
}

// The signal sent to To do (its ticket when it has one), shown on the
// Factory page at once.
async function fixedFor(
  on: Parameters<typeof signalsPlug>[0],
  id: string,
  along: string[],
): Promise<HandOffState> {
  const { signals, held, added } = await sendToBuilder(
    {
      store: on.store(),
      sorter: on.sorter,
      cards: on.cards,
      ...(on.ready && { ready: on.ready }),
    },
    [id],
  );
  on.changed("signals");
  const card = Number(signals[0]?.to?.slice(1));
  await on.placed(card).catch(() => undefined);
  // Held for a newer decision: it is not in To do, its question says why.
  const question = await overtakenAsked(on.cards(), card);
  if (question) return { state: "question", card, question };
  return {
    state: held ? "kobbles" : "done",
    card,
    ...(added && { added }),
    ...(along.length > 0 && { along }),
  };
}

const SIGNAL_BUTTONS = [
  button({
    name: "dismiss_signal",
    description: "Puts a signal aside as needing nothing (Dismiss).",
    route: "POST /api/kobble/signals/dismiss",
    input: { id: z.string().describe("The signal's id.") },
    asks: true,
    did: (_a, { id }) => `Dismissed ${id}.`,
  }),
  button({
    name: "sort_signals",
    description:
      "Goes through the new signals and groups them into things to deal with (Go through them).",
    route: "POST /api/kobble/signals/sort",
    asks: false,
    did: () => "Going through the signals.",
    to: "/signals",
  }),
];

function listNewSignals(store: () => KobbleStore) {
  return handOff({
    name: "list_new_signals",
    reads: true,
    description: "The signals not sorted on yet: id, kind, what it says.",
    run: () => {
      const fresh = store()
        .all("signals")
        .filter((one) => one.status === "new");
      return {
        said:
          fresh.length === 0
            ? "No new signals."
            : fresh
                .map((one) => `- ${one.id} (${one.type}): ${one.text}`)
                .join("\n"),
      };
    },
  });
}
