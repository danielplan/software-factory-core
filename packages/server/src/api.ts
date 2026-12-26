// What the server and the web interface say to each other: the state the
// page shows, and the requests its buttons send. The web interface imports
// these types only.

import type { Merging } from "./api-merging.ts";
import type { BuildSign, StartedOn } from "./build-sign-view.ts";
import type { Proven, TryWord } from "./page-view.ts";
import type { Asking, StuckView } from "./asking-view.ts";
import type { FlowView } from "./flow-view.ts";
import type {
  Company,
  GroupView,
  ShownView,
  SlotState,
  Said,
} from "@software-factory/core";

import type { Board } from "./connect/board-file.ts";
import type { SetupNeedView } from "./product-keys.ts";
import type { IconName } from "./icons.ts";
import type { ServedPart } from "./served-parts.ts";

export type KitView = {
  id: string;
  name: string;
  about: string;
  kind: string;
  canCreate: boolean;
  // Who made it: Kobble ships every kit today; a team's own kit will say so.
  madeBy: "kobble" | "team";
  // What it teaches the kobolds, by key: rules, a starter, checks, tools.
  brings: ("rules" | "starter" | "checks" | "tools")[];
};

export type ProductView = {
  id: string;
  name: string;
  kind: string;
  // The kit that knows its kind.
  kit: string;
  about: string;
  folder: string;
  port: number | null;
  commands: Record<string, string>;
  users: { who: string; does: string }[];
  // The keys it needs from its owner, each with whether it is set; never
  // their values.
  setup: SetupNeedView[];
};

// Work that takes a while (making a new product with its starter): what it
// is, how far it is, and what went wrong.
export type Job = {
  id: string;
  label: string;
  state: "waiting" | "working" | "done" | "failed";
  log: string[];
};

// A card on the connected board, as the Board tab shows it.
export type CardView = {
  number: number;
  title: string;
  stage: Stage | null;
  column: string;
  url: string;
  // The open cards it waits for (it is built after them).
  waitsFor?: number[];
  // The pull request the builder opened for it, once it has.
  pullRequest: string | null;
  // Its pull request's state, once it has one.
  pullRequestState?: "open" | "draft" | "merged" | "closed" | null;
  // Its open pull request clashes with main.
  conflict?: boolean;
  // A merge or Resolve is under way or in line (merge-queue.ts).
  merging?: Merging | null;
  // The owner's answer to its question, while the builder has it.
  answered?: string | null;
  // In Review: how much of its page is ticked, and what is open. None when
  // its page ticks nothing.
  proven?: Proven | null;
  // In Review and Done: Try it's word on it.
  verdict?: TryWord | null;
  // Who builds it now, while it is in In progress: the account of the
  // factory that took it, and whether that factory is this one.
  builtBy?: { who: string; here: boolean } | null;
  // What the builder is doing on it, while it is in In progress.
  sign?: BuildSign | null;
  // Where it was last started, for a card back in To do.
  startedOn?: StartedOn | null;
  closed: boolean;
  // It waits in Done for a person to say whether it worked (Kobble).
  asks: boolean;
  // Its labels where it is tracked (its type, stuck mark, build line …).
  labels?: string[];
  // What kind of work it is (its "type: …" label), when it has one.
  type?: "bug" | "feature" | "improvement" | null;
  // The builder got stuck on it (its stuck label): not a new idea.
  stuck?: boolean;
  // A hand-off made it but has not finished (its "factory: hand-off not
  // finished" label): handing off again finishes it.
  unfinished?: boolean;
  // Agreed work waiting in To do for Let in (its "factory: planned" label),
  // with the builder's estimate read from its text, when it has one.
  planned?: boolean;
  estimate?: string | null;
  // The team's stage that holds it (its "stage: …" label), when one does:
  // it is that piece of work's stage while it is not Done.
  held?: string | null;
  // Handed back to the builder with the owner's hint (in To do).
  hint?: boolean;
  // It would start but waits for the hold on new cards (a new Kobble waits
  // for the jobs under way): the builder's `hold` says what for.
  waitsForHold?: boolean;
  // Deprecated, to be removed in a later release: never set now, as the
  // builder takes no merged change back out.
  reverted?: boolean;
};

// What the builder is doing: on or off, the card it works on, its last
// step, and what went wrong last.
// A card the builder is on: what kind of work, and its latest step.
type Working = {
  number: number;
  title: string;
  what: string;
  activity: string | null;
  // Everything it did on the card so far (its last steps), oldest first.
  steps: string[];
};

// A card's latest step and its last steps, sent on their own while a job
// runs (the stream's `activity` event), so the page need not read the whole
// state again for each line.
export type ActivityView = {
  number: number;
  activity: string | null;
  steps: string[];
};

export type BuilderView = {
  on: boolean;
  working: Working | null;
  // The other cards it works on at the same time (cards at once).
  also: Working[];
  activity: string | null;
  // Its last steps on that card, oldest first.
  steps: string[];
  problem: string | null;
  // While a new Kobble waits for the jobs under way and no new card starts:
  // the cards it waits for (the jobs under way) and the ones that start
  // after it, in order. None when jobs start as usual.
  hold?: { waitsFor: number[]; next: number[] } | null;
};

// The coach answering in the cards: on or off, and the card it answers.
export type CoachInCardsView = {
  on: boolean;
  working: number | null;
  also: number[];
  steps: string[];
};

export type WorkView = {
  cards: CardView[];
  // Why the cards could not be read last time.
  problem: string | null;
  // When the board was last read (ISO time); none before the first time.
  read: string | null;
  builder: BuilderView;
  // The tracker can put To do's cards in order (Cards' `place`).
  orders?: boolean;
  coach: CoachInCardsView;
  // The cards where the factory waits for the owner's answer.
  asking?: Asking[];
  // The cards the builder got stuck on, oldest first.
  stuck?: StuckView[];
  // GitHub's signals as they happen; none before they are set up.
  signals?: { live: boolean; moves: boolean; problem: string | null };
};

export type State =
  | {
      mode: "setup";
      // The project being set up; its factory goes in its factory folder.
      project: string;
      kits: KitView[];
      jobs: Job[];
      coach: CoachView;
    }
  | {
      mode: "factory";
      // The project, and its factory folder in it.
      project: string;
      root: string;
      company: Company;
      products: ProductView[];
      parts: ServedPart[];
      settings: GroupView[];
      problems: string[];
      // Settings in factory.json this Kobble does not know, by full name.
      unknownSettings: string[];
      kits: KitView[];
      jobs: Job[];
      ideas: IdeaView[];
      // The connected board's cards, and who works them; none without a
      // connected board.
      work: WorkView | null;
      // The connected boards, by tracker add-on (board.json).
      board: Board;
      // Every add-on there is, on or off.
      addOns: AddOnView[];
      // The stages of work of the installed extensions, in order, and the
      // place two of them both fit (the team is asked in Settings).
      stages: StagesView;
      // The build line of the installed extensions (Factory › Flow).
      flow: FlowView;
      // The jobs the factory fills once for every extension (where the code
      // lives, where the tasks are kept): who can fill each, and who does.
      slots: SlotState[];
      // Just set up: connecting where work is tracked comes first.
      onboarding: boolean;
    };

// A product to describe in the new factory: found in existing code, or new
// (made with its kit's starter in `folder`).
export type SetupProduct = {
  id: string;
  name: string;
  kind: string;
  folder: string;
  about: string;
  port?: number;
  commands?: Record<string, string>;
  isNew: boolean;
  users?: { who: string; does: string }[];
  dependsOn?: string[];
  // Its first blueprint, drafted from its code.
  blueprint?: string;
  // Its made-up world's folder and its settings in a working copy, from
  // its kit's starter (create-products.ts).
  world?: string;
  copyEnv?: Record<string, string>;
  tryIt?: { about: string; situation: string };
};

// The map the setup coach draws with the owner: how the project works, in
// small cards framed in areas and joined by arrows. It is only a picture to
// plan with; the coach writes the factory itself once the owner says so.
export type Draft = {
  cards: Card[];
  // Arrows from card to card (steps in order, who uses what).
  links: { id: string; from: string; to: string; label: string }[];
  // Where the owner put a card by hand; the others are arranged.
  places: Record<string, { x: number; y: number }>;
  // What the coach points the owner to: cards by id and areas by name. The
  // canvas moves there each time it is set (n counts the times).
  focus: { ids: string[]; areas: string[]; n: number };
  // The setup coach says the map holds what building the factory needs:
  // only then is the owner offered to build it.
  ready?: boolean;
};

// The icons a card or an item can show (icons.ts).
export { ICONS, type IconName } from "./icons.ts";

// One card on the map: a short title, a line of text if needed, and an
// icon; or a picture from the project with its title as the caption; in an
// area if the coach gives it one. A rule (what must never happen) or a
// question (still open) is marked as one. A guess from the code is not
// confirmed until the owner agrees.
export type Card = {
  id: string;
  area?: string;
  title: string;
  text?: string;
  icon?: IconName;
  // A picture from the project, by its path inside it.
  picture?: string;
  tone?: "rule" | "question";
  confirmed: boolean;
};

// Who said it: the coach, the owner, or a member beside the coach in an
// exploration's group chat: Doodle's build ("tinker"), whose message carries its job, or the
// Expert, whose message carries its point (or the point it answers).
export type CoachMessage = Omit<Said, "from"> & {
  from: "coach" | "owner" | "tinker" | "expert";
  // The owner's words said while the kobold worked, not taken in yet: shown
  // under its answer, with a mark, until it takes them in.
  waiting?: true;
};

// The stages agreed work goes through, on the connected board (its
// columns matched to them). There is no planning stage: work is thought
// through outside the factory (an exploration, a signal), so a card in To
// do is the go-ahead to build it, its text the plan.
export const STAGES = ["backlog", "todo", "doing", "review", "done"] as const;
export type Stage = (typeof STAGES)[number];
export type StageMap = Record<Stage, string>;

// One of the factory's ideas: its conversation with the idea coach and its
// map, as the setup coach's (CoachView), and whether the plan is agreed.
export type IdeaView = CoachView & {
  id: string;
  title: string;
  // A draft until the owner agrees to its plan; then a stage on the board.
  status: "draft" | Stage;
  created: string;
  updated: string;
};

// The setup coach's conversation: what was said, the reply being written,
// what it is doing right now, and why it cannot answer, if it cannot.
export type CoachView = {
  messages: CoachMessage[];
  writing: string | null;
  activity: string | null;
  working: boolean;
  // A turn was asked for: the canvas is shown.
  started: boolean;
  problem: string | null;
  draft: Draft;
  // Planning on the map, or building the factory (the owner said so).
  phase: "plan" | "build";
  // The coach has written a factory that can be opened.
  made: boolean;
};

// The guided setup's steps, each showing the map's area of the same name
// (the coach draws into these areas). "What each must keep" is drawn but
// not shown: it goes into the products' blueprints.
export const SETUP_AREAS = {
  product: "Your product",
  people: "Who it's for",
  team: "Team and board",
  how: "How Kobble works",
  bring: "Bring over",
  start: "Where to start",
  keep: "What each must keep",
} as const;

// The owner's own change to the map: a card taken off, or moved. What a
// card says is changed by talking to the coach.
export type ChangeDraft =
  | { remove: string }
  | { move: { id: string; x: number; y: number } }
  // A card the owner adds (a persona in "Who it's for"), agreed already.
  | { add: { area: string; title: string; text?: string } }
  // A card the owner corrects in place: agreed from then on.
  | { edit: { id: string; title?: string; text?: string } };

// The company the coach names, which makes the factory's folder.
export type CreateCompany = { name: string; about: string };

export type AddOnView = {
  id: string;
  name: string;
  about: string;
  // Ships with the factory (on unless switched off).
  builtIn: boolean;
  on: boolean;
  // Tracks work: a board to connect.
  tracker: boolean;
  // Needed in every factory: it cannot be removed.
  always: boolean;
  // The extensions it needs, by id.
  needs: string[];
  // The jobs it uses that the factory fills once ("code", "tasks").
  slots: string[];
  // What it brings, by id: pages, Home blocks, kobolds, stages.
  brings: {
    pages: string[];
    blocks: string[];
    kobolds: string[];
    stages: string[];
  };
  // The pages, Home blocks and stages it describes (a team's own), with the
  // lists read now; Kobble's own are drawn by the page in code.
  screens: {
    pages: ShownView[];
    blocks: ShownView[];
    stages: { id: string; name: string }[];
  };
  // Its settings groups, by id (shown while it is on).
  settings: string[];
};

export type StagesView = {
  order: {
    id: string;
    name: string;
    by: string;
    // The checks work passes to leave it.
    checks: { id: string; name: string }[];
  }[];
  clash: { first: string; second: string } | null;
};
export type { ShownPart, ShownView, SlotState } from "@software-factory/core";
export type { Asking, Finish, StuckView } from "./asking-view.ts";
export type { Board } from "./connect/board-file.ts";
