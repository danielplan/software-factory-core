// What the Explorations pages show: the list (being explored, with what the
// canvas holds and one line from the kobold; waiting; handed off and
// dropped) and one exploration with its board, its prototypes as they run,
// their tests, and the conversation.

import {
  type Board,
  type DoingKind,
  type Exploration,
  type Face,
  faceOf,
  type Heard,
  type KobbleStore,
  type HouseRule,
  type PersonaTest,
  type PlanCard,
  type Thing,
  runsApp,
} from "@software-factory/core";

import { houseRulesOf } from "./expert-files.ts";
import type { Looking } from "./expert-words.ts";

import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { VersionRun } from "../../prototypes/mode.ts";

import { STEP_MARK } from "../../coach/kept-steps.ts";
import { completed } from "./board-things.ts";
import { type CardPicture, cardPicture } from "./card-picture.ts";
import { planSpec } from "./card.ts";
import { planNow } from "./plan-text.ts";
import type { TalkView } from "./talk-view.ts";

const specOf = (card: PlanCard | null, plan: string, board: Board) =>
  plan ? planSpec(plan, card, board) : null;

type PersonaTag = { id: string; name: string; face: Face };

export type ExplorationRow = Pick<
  Exploration,
  "id" | "title" | "status" | "idea" | "work"
> & {
  personas: PersonaTag[];
  signals: number;
  // The board in small, for its preview: each thing's kind, a few of its
  // own words, whether it is agreed, and the arrows.
  things: { id: string; kind: Thing["kind"]; agreed: boolean; label: string }[];
  links: { from: string; to: string }[];
  // The live picture of its prototype (card-picture.ts), instead of the
  // board's preview; none while there is no prototype picture.
  picture: CardPicture | null;
  // The question open in the talk; none when nothing is asked.
  line: string | null;
  // What the kobold is busy with here right now (making a prototype,
  // thinking), or null.
  busy: string | null;
  // The version Doodle makes here right now, what it does and since when
  // (the sidebar's "Your kobolds" shows Doodle while it works), or null.
  making: {
    version: string;
    doing: DoingKind | null;
    since: string | null;
  } | null;
  // Whether anything is written in its plan.
  planned: boolean;
  // A hand-off that stopped part-way: how many cards it made, and whether it
  // is being finished now. None otherwise.
  handOff: { parts: number; running: boolean } | null;
};

export type ExplorationsView = {
  exploring: ExplorationRow[];
  done: ExplorationRow[];
};

// A prototype's last persona test, in short.
export type TestResult = {
  id: string;
  status: PersonaTest["status"];
  steps: number;
  asExpected: number;
  persona: string;
};

export type ExplorationPage = {
  exploration: Exploration;
  personas: PersonaTag[];
  // What it heard, from its own copy, with each persona's name and face.
  heard: (Heard & { personaName: string | null; personaFace: Face | null })[];
  board: Board;
  runs: VersionRun[];
  // Whether a prototype can run here (the project names a start command):
  // without one, the board does not start its prototype by itself.
  canRun: boolean;
  // Whether it can start over from fresh demo data (the project names a
  // reset command): without one, the board has no Start over.
  canStartOver: boolean;
  // The other made-up data the prototype can show (ordinary day, first
  // visit, a busy week) and the one it shows now: the switch on its frame.
  // Only for a product that changes with them: `kind` says how ("world": the
  // exploration's shared made-up world, which `current` names; "own": each
  // prototype starts again through the project's reset command, and its run
  // says the situation it is in); none (no switch) while the product uses
  // none.
  situations: {
    kind: "world" | "own" | null;
    names: { key: string; name: string; about: string }[];
    current: string | null;
    // Whether a prototype reads the made-up world: when none does (and the
    // prototype's own `?state=` is all there is), the world's situations
    // change nothing on its page.
    reads: boolean;
    // How often the team switched the shared world's situation: when it
    // grows, the board loads each prototype frame again.
    switches: number;
  };
  tests: Record<string, TestResult | null>;
  talk: TalkView;
  // Being handed off now (quietly: the page only keeps its button busy).
  handingOff: boolean;
  // Prototypes never made (their copy could not be made): Hand off does
  // not wait for them (unmade.ts).
  unmade: string[];
  // The plan card the kobold writes while the team talks; none yet.
  card: PlanCard | null;
  // The plan as written (plan-text.ts).
  plan: string;
  // The card as the issue the builder gets (Markdown with Mermaid); none
  // while nothing is written.
  spec: string | null;
  // What the Expert is looking at now, because somebody asked or before what
  // they'll get (nothing while it reads along); the team's house rules; and
  // whether a persona can be sent to try a prototype (Testing installed, and a persona to send).
  expert: { looking: Looking | null };
  rules: HouseRule[];
  canTest: boolean;
  // The theme tokens of the product the sketches are drawn in (product-
  // look.ts): screen sketches look like the app, not like Kobble.
  look: Record<string, string>;
};

// The personas an exploration is for, as Personas has them (none while it
// is not installed).
function tagsOf(personas: PersonasPlug | null, ids: string[]): PersonaTag[] {
  return ids.flatMap((id) => {
    const persona = personas?.get(id) ?? null;
    return persona ? [{ id, name: persona.name, face: faceOf(persona) }] : [];
  });
}

// The question open in the talk: Doodle's newest quick question without an
// answer, else the question its last message ends on while nobody replied;
// null when nothing is asked.
function openQuestion(talk: TalkView): string | null {
  const open = talk.messages.findLast((m) => m.ask && !m.ask.answered)?.ask;
  if (open && "question" in open) return open.question;
  const at = talk.messages.findLastIndex((m) => m.from === "kobold");
  const said = talk.messages[at];
  if (!said) return null;
  if (said.ask && "question" in said.ask) return null;
  if (talk.messages.slice(at + 1).some((m) => m.from === "you")) return null;
  const question = said.text
    .replace(new RegExp(STEP_MARK, "g"), "")
    .split(/(?<=[.!?])\s+/)
    .findLast((sentence) => sentence.trim().endsWith("?"));
  return question?.trim() ?? null;
}

export function explorationsView(
  store: KobbleStore,
  talk: (id: string) => TalkView,
  runs: (id: string) => VersionRun[] = () => [],
  personas: PersonasPlug | null = null,
  handingOff: (id: string) => boolean = () => false,
): ExplorationsView {
  const rows = store.all("explorations").map((exploration) => {
    const board = completed(exploration, store.board(exploration.id));
    return {
      id: exploration.id,
      title: exploration.title,
      status: exploration.status,
      idea: exploration.idea,
      work: exploration.work,
      personas: tagsOf(personas, exploration.personas),
      signals: exploration.signals.length,
      // Pen marks are on a card, not cards of their own.
      things: board.things
        .filter((thing) => thing.kind !== "mark")
        .map((thing) => ({
          id: thing.id,
          // A card that runs the app reads as what there is to try.
          kind: runsApp(thing) ? ("prototype" as const) : thing.kind,
          agreed: thing.agreed,
          label: labelOf(thing, exploration.idea),
        })),
      links: board.links.map(({ from, to }) => ({ from, to })),
      picture: cardPicture(store.root, exploration.id, board),
      line:
        exploration.status === "exploring"
          ? openQuestion(talk(exploration.id))
          : null,
      busy: busyWith(talk(exploration.id), runs(exploration.id)),
      making: makingOf(runs(exploration.id)),
      planned: planNow(store, exploration.id) !== "",
      handOff: handOffOf(exploration, handingOff(exploration.id)),
    };
  });
  return {
    exploring: rows.filter((row) => row.status === "exploring"),
    done: rows.filter((row) => ["handed-off", "dropped"].includes(row.status)),
  };
}

// A hand-off is unfinished while the exploration is not done with and
// remembers cards it made; `running` says one goes on now.
function handOffOf(
  exploration: Exploration,
  running: boolean,
): ExplorationRow["handOff"] {
  const parts = exploration.partCards?.length ?? 0;
  const open = !["handed-off", "dropped"].includes(exploration.status);
  return open && parts > 0 ? { parts, running } : null;
}

export function explorationPage(
  store: KobbleStore,
  exploration: Exploration,
  more: {
    runs: VersionRun[];
    canRun: boolean;
    canStartOver: boolean;
    situations: ExplorationPage["situations"];
    talk: TalkView;
    handingOff: boolean;
    unmade: string[];
    // Who it is for (Personas' plug), and its prototypes' tests (Testing's).
    personas: PersonasPlug | null;
    testing: TestsPlug | null;
    expertLooking: Looking | null;
    look: Record<string, string>;
  },
): ExplorationPage {
  const board = completed(exploration, store.board(exploration.id));
  const tests =
    more.testing?.of(
      board.things.flatMap((made) => (runsApp(made) ? made.tests : [])),
    ) ?? [];

  return {
    exploration,
    personas: tagsOf(more.personas, exploration.personas),
    heard: heardWith(exploration, more.personas),
    board,
    runs: more.runs,
    canRun: more.canRun,
    canStartOver: more.canStartOver,
    situations: more.situations,
    tests: Object.fromEntries(
      board.things.flatMap((made) => {
        if (!runsApp(made)) return [];
        const last = tests.find((test) => test.id === made.tests.at(-1));
        return [[made.key, last ? resultOf(last) : null]];
      }),
    ),
    talk: more.talk,
    handingOff: more.handingOff,
    unmade: more.unmade,
    card: store.card(exploration.id),
    plan: planNow(store, exploration.id),
    spec: specOf(
      store.card(exploration.id),
      planNow(store, exploration.id),
      board,
    ),
    expert: { looking: more.expertLooking },
    rules: houseRulesOf(store).rules,
    canTest: Boolean(more.testing) && exploration.personas.length > 0,
    look: more.look,
  };
}

// What it heard, with each persona's name and face.
function heardWith(exploration: Exploration, personas: PersonasPlug | null) {
  return exploration.heard.map((one) => {
    const persona = one.persona ? (personas?.get(one.persona) ?? null) : null;
    return {
      ...one,
      personaName: persona?.name ?? null,
      personaFace: persona ? faceOf(persona) : null,
    };
  });
}

function resultOf(test: PersonaTest): TestResult {
  return {
    id: test.id,
    status: test.status,
    steps: test.steps.length,
    asExpected: test.steps.filter((step) => step.asExpected).length,
    persona: test.persona,
  };
}

// A thing's own words, short enough for the preview.
function labelOf(thing: Thing, idea: string): string {
  const words = (() => {
    switch (thing.kind) {
      case "idea":
        return idea;
      case "heard":
        return "What we heard";
      case "note":
        return thing.text;
      case "prototype":
        return `${thing.key}: ${thing.name}`;
      case "sketch":
      case "mark":
        return "Drawing";
      default:
        return thing.title;
    }
  })();
  const plain = plainWords(words);
  return plain.length > 60 ? `${plain.slice(0, 57).trimEnd()}…` : plain;
}

// Markdown's marks taken out (bold, code, headings, list bullets, a link's
// address), so a cut never leaves half a mark; one line.
export function plainWords(text: string): string {
  const lines = text.split("\n").map((line) => {
    const bare = line.trimStart();
    const start = ["#", "-", "*", "+", ">"].find((mark) =>
      bare.startsWith(`${mark} `),
    );
    return start ? bare.slice(bare.indexOf(" ") + 1) : bare.replace(/^#+ /, "");
  });
  return linksAsWords(lines.join(" "))
    .replaceAll("**", "")
    .replaceAll("__", "")
    .replaceAll("`", "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

// [words](address) → words.
function linksAsWords(text: string): string {
  let out = "";
  let at = 0;
  for (;;) {
    const middle = text.indexOf("](", at);
    const open = middle < 0 ? -1 : text.lastIndexOf("[", middle);
    const close = middle < 0 ? -1 : text.indexOf(")", middle);
    if (open < at || close < 0) return out + text.slice(at);
    out += text.slice(at, open) + text.slice(open + 1, middle);
    at = close + 1;
  }
}

// The version being made in one exploration, as Doodle's name tag needs it.
function makingOf(runs: VersionRun[]): ExplorationRow["making"] {
  const run = runs.find((one) => one.making);
  if (!run) return null;
  return { version: run.version, doing: run.doing, since: run.since };
}

// What the kobold is busy with in one exploration.
function busyWith(talk: TalkView, runs: VersionRun[]): string | null {
  const making = runs.find((run) => run.making);
  if (making) return `Making prototype ${making.version}`;
  if (talk.writing !== null || talk.doing !== null) return "Thinking";
  return null;
}
