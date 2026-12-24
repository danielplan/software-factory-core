// The connected board, worked on this computer: its cards read every few
// minutes (EVERY_MS; less often while the code host's signals come as they
// happen, connect-work.ts), at once when asked or when something happens
// (a job's step, its end), and shown on the Board tab, within the tracker's
// limit (tracker-limit.ts). While the coach or the builder is on, each
// reading also applies the rules (decide.ts): cards merged or closed go to
// Done, a card in Ready without an agreed plan goes back to Planning, and
// each lane (the coach's, the builder's) starts its next job when it is
// free. A card Kobble waits for "did it work?" about is shown asking it, in
// Done, until a person answers. The cards the builder got stuck on are shown
// apart (Stuck); the owner's hint on one hands it back to the builder (To do).

import type {
  ActivityView,
  Asking,
  BuilderView,
  CardView,
  StuckView,
  WorkView,
} from "../../../api.ts";
import { type Card, type Cards } from "../../../cards/cards.ts";
import {
  type BoardCard,
  decide,
  type Decision,
  handedBack,
  type Job,
  type Lane,
  stuckCards,
  askingOf,
} from "./decide.ts";
import { Hold } from "./hold.ts";
import type { Jobs } from "./jobs.ts";
import { askingIfItWorked, cardViewsOf, estimatesOf } from "./card-views.ts";
import { withCleanCopies } from "./card-controls.ts";
import { markComment } from "./protocol.ts";
import type { PullRequests } from "../../../code-host.ts";
import { KeptDetails, snapshotOf } from "./snapshot.ts";
import { TrackerLimit } from "./tracker-limit.ts";
import {
  addStep,
  hasPlace,
  inLane,
  type Running,
  workingOf,
} from "./running.ts";
import { reviewMarks, reviewMarksIn } from "./review-cards.ts";
import { Unplaced } from "./unplaced.ts";
import { SharedWait } from "./usage-limit.ts";
import { SeenPullRequests } from "./seen-pull-requests.ts";
import { BuildSigns, type LocalStep } from "./build-sign.ts";

export const EVERY_MS = 5 * 60_000;

export type BoardWorkOptions = {
  cards: Cards;
  pullRequests: PullRequests;
  jobs: Jobs;
  onChange: () => void;
  // A job's line changed: its card's latest step and last steps. Not an
  // onChange, which says the whole state did.
  onActivity?: (activity: ActivityView) => void;
  everyMs?: number;
  now?: () => Date;
  // The issues Kobble waits for "did it work?" about; none without records.
  waiting?: () => ReadonlySet<number>;
  // Cards each lane works on at once (the Builder setting); 1 when not given.
  places?: () => number;
  // The builder on from the start (off when not given); told each switch.
  building?: boolean;
  rememberBuilder?: (on: boolean) => void;
  // This factory's name (claim.ts): cards another factory started are left
  // to it.
  builder?: string;
  // What this factory's own job on a card is doing now (the card's status
  // sign when it is built here); none: it shows no step.
  local?: (number: number) => LocalStep | null;
  // Lets go of the cards that left building here (card-copies.ts), before
  // any new job starts.
  settle?: (cards: Card[], taken: ReadonlySet<number>) => Promise<void>;
};

export class BoardWork {
  private readonly options: BoardWorkOptions;
  private cards: CardView[] = [];
  // The estimate on each Planned card, read with its text.
  private estimates: ReadonlyMap<number, string> = new Map();
  // The pull requests the builder opened, by card, from the last reading.
  private seen = new SeenPullRequests();
  // The cards that ask "did it work?": closed or in Done at the last
  // reading, and finished by the rules' last decision (a merged pull
  // request may leave its card open).
  private asked = new Set<number>();
  private decided = new Set<number>();
  private asking: Asking[] = [];
  private stuck: StuckView[] = [];
  // The cards in To do handed back with the owner's hint.
  private hinted = new Set<number>();
  private inReview: ReturnType<typeof reviewMarks> = new Map();
  private unplaced = new Unplaced();
  private readonly signs = new BuildSigns();
  private problem: string | null = null;
  private laneProblem: string | null = null;
  private read: string | null = null;
  private readonly limit = new TrackerLimit();
  private readonly kept = new KeptDetails();
  private timer: NodeJS.Timeout | null = null;
  private reading: Promise<void> | null = null;
  private next: Promise<void> | null = null;
  private readonly on: Record<Lane, boolean>;
  // The jobs under way, by card.
  private readonly running = new Map<number, Running>();
  // The jobs that ended while the board was being read: what that reading
  // says of their cards is from before they ended, so they are not taken
  // again on its word (the next reading sees them as they are).
  private readonly endedWhileReading = new Set<number>();
  // Claude's usage limit, or GitHub's: no new job starts before then.
  readonly wait = new SharedWait();
  // Why no new job starts for now (a new Kobble waits for the jobs under
  // way to end); none: jobs start.
  private readonly holding = new Hold();

  constructor(options: BoardWorkOptions) {
    this.options = options;
    this.on = { chat: false, build: options.building === true };
  }

  view(): WorkView {
    const [building, ...alsoBuilding] = inLane(this.running, "build");
    const planning = inLane(this.running, "chat");
    const builder: BuilderView = {
      on: this.on.build,
      working: building ? workingOf(building) : null,
      also: alsoBuilding.map(workingOf),
      activity: building?.steps.at(-1) ?? null,
      steps: building?.steps ?? [],
      problem:
        this.laneProblem ?? this.holding.words ?? this.wait.words(this.now()),
      hold: this.holding.view(this.running.keys()),
    };
    const waiting = this.waiting();
    const signs = this.signs.of(this.options, this.now());
    return {
      cards: this.cards.map((card) => ({
        ...card,
        sign: signs.get(card.number) ?? null,
        asks:
          (this.asked.has(card.number) || this.decided.has(card.number)) &&
          waiting.has(card.number),
        hint: this.hinted.has(card.number),
        notSeen: this.inReview.get(card.number)?.notSeen ?? null,
        learned: this.inReview.get(card.number)?.learned,
        waitsForHold: this.holding.keeps(card.number),
      })),
      problem: this.problem,
      read: this.read,
      asking: this.asking,
      // Not one a job is on: it is being built.
      stuck: this.stuck.filter((one) => !this.running.has(one.number)),
      builder,
      orders: this.options.cards.place !== undefined,
      coach: {
        on: this.on.chat,
        working: planning[0]?.job.number ?? null,
        also: planning.slice(1).map((one) => one.job.number),
        steps: planning[0]?.steps ?? [],
      },
    };
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  // The owner's answer to a card the factory waits on, from the Factory
  // page: a comment on the card, as if written on GitHub. A stuck card is
  // handed back to the builder with it: moved to To do.
  async answer(number: number, text: string): Promise<void> {
    await this.options.cards.comment(number, text);
    const stopped = this.stuck.find((one) => one.number === number);
    if (stopped) await this.options.jobs.handBack(number, stopped.ask !== null);
    this.asking = this.asking.filter((one) => one.number !== number);
    this.stuck = this.stuck.filter((one) => one.number !== number);
    this.options.onChange();
    void this.refresh();
  }

  // The coach (chat) or the builder (build) on or off; off finishes the job
  // it is on and takes no more.
  switch(lane: Lane, on: boolean): void {
    this.on[lane] = on;
    if (lane === "build") this.options.rememberBuilder?.(on);
    if (on) this.laneProblem = null;
    this.options.onChange();
    if (on) void this.refresh();
  }

  // No new job starts while held (why, in words); the jobs under way go
  // on. Null takes jobs again.
  hold(why: string | null): void {
    this.holding.set(why);
    this.options.onChange();
    // Read the board now, to know which cards the hold keeps waiting.
    void this.refresh();
  }

  // True while a job is under way on a card.
  busy(): boolean {
    return this.running.size > 0;
  }

  // Reads the board now, then every few minutes (or as often as asked).
  start(): void {
    this.stop();
    void this.refresh();
    this.every(this.options.everyMs ?? EVERY_MS);
  }

  // How often the board is read from now on: less often while GitHub's
  // signals come as they happen.
  every(ms: number): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      void this.timed();
    }, ms);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // A timed reading: skipped while the allowance runs low and the last
  // reading is recent.
  async timed(): Promise<void> {
    if (this.limit.waits(this.now())) return;
    await this.refresh();
  }

  // One reading at a time. Asked while one is under way, it answers only
  // after the next: that one may have listed the board before the change.
  async refresh(): Promise<void> {
    if (this.limit.resting(this.now())) return;
    if (this.reading) {
      this.next ??= this.reading.then(() => {
        this.next = null;
        return this.refresh();
      });
      await this.next;
      return;
    }
    this.reading = this.readAndWork().finally(() => {
      this.reading = null;
    });
    await this.reading;
  }

  private async readAndWork(): Promise<void> {
    this.endedWhileReading.clear();
    try {
      const listed = await this.options.cards.list();
      this.limit.read(this.now(), this.options.cards.allowance?.() ?? null);
      this.estimates = await estimatesOf(listed, this.options.cards);
      const worked = this.on.chat || this.on.build;
      if (!worked)
        this.inReview = await reviewMarksIn(listed, (c) => this.snapshot(c));
      this.show(listed);
      // Out of reach now, it is tried again with the next reading.
      await this.options.settle?.(listed, this.taken()).catch(() => undefined);
      if (worked) await this.work(listed);
      else await this.signs.watch(listed, (cards) => this.snapshot(cards));
    } catch (error) {
      this.problem = this.limit.refused(error, this.now()) ?? messageOf(error);
      this.options.onChange();
    }
  }

  // The cards a job is on, or was as this reading began.
  private taken(): Set<number> {
    return new Set([...this.running.keys(), ...this.endedWhileReading]);
  }

  private waiting(): ReadonlySet<number> {
    return this.options.waiting?.() ?? new Set();
  }

  private show(listed: Card[]): void {
    this.asked = askingIfItWorked(listed, this.waiting());
    this.cards = cardViewsOf(
      listed,
      this.seen,
      (number) => this.options.jobs.wasReverted(number),
      this.estimates,
    );
    this.problem = this.limit.words(this.now());
    this.read = this.now().toISOString();
    this.options.onChange();
  }

  private snapshot(listed: Card[]): Promise<BoardCard[]> {
    return snapshotOf(listed, this.options, this.waiting(), this.kept);
  }

  private async work(listed: Card[]): Promise<void> {
    const board = await this.snapshot(listed);
    this.signs.note(board);
    this.notePullRequests(board);
    this.asking = askingOf(board);
    this.stuck = await withCleanCopies(stuckCards(board));
    this.hinted = new Set(board.filter(handedBack).map((card) => card.number));
    this.inReview = reviewMarks(board);
    const busy = new Set([...this.taken(), ...this.options.jobs.justLost()]);
    const decision = this.unplaced.settle(
      decide(board, busy, this.now(), this.options.builder),
      board,
    );
    this.decided = new Set(decision.asks);
    await this.apply(decision);
    const paused = this.wait.words(this.now()) !== null;
    const skipped = (job: Job) => !this.on[job.lane] || busy.has(job.number);
    if (this.holding.note(decision.jobs, skipped)) this.options.onChange();
    for (const next of paused || this.holding.words ? [] : decision.jobs) {
      const card = board.find((c) => c.number === next.number);
      const places = this.options.places?.() ?? 1;
      if (card && !skipped(next) && hasPlace(this.running, next.lane, places))
        this.begin(next, card);
    }
  }

  // The rules' moves (to Done always; the rest while the builder is on),
  // stuck marks and comments.
  private async apply(decision: Decision): Promise<void> {
    const { cards } = this.options;
    if (this.on.build)
      for (const number of decision.stuck)
        await cards.markStuck?.(number, true);
    for (const move of decision.moves)
      if (move.stage === "done" || this.on.build)
        await cards.move(move.number, move.stage);
    if (this.on.build)
      for (const c of decision.comments)
        await cards.comment(c.number, markComment(c.body, c.note));
  }

  // The pull requests the cards have, shown on them from now on, and who
  // builds the ones in In progress (seen-pull-requests.ts).
  private notePullRequests(board: BoardCard[]): void {
    this.seen.note(board, this.options);
    this.cards = this.cards.map((c) => ({ ...c, ...this.seen.of(c.number) }));
  }

  private begin(job: Job, card: BoardCard): void {
    const running: Running = { job, title: card.title, steps: [] };
    this.running.set(job.number, running);
    this.options.onChange();
    void this.options.jobs
      .run(
        card,
        (line) => {
          // Only this card's line changed: sent on its own, not as the
          // whole state.
          this.options.onActivity?.(addStep(running, line));
        },
        {
          // Set at once, before the card's note goes: a reading meanwhile
          // starts no other card that could not run either.
          onPause: (pause) => {
            this.wait.set(pause);
          },
          // The card may have moved (taking it) and no event of a board on
          // this computer says so: it is read again at each step.
          onStep: () => {
            void this.refresh();
          },
        },
      )
      .catch((error: unknown) => {
        this.laneProblem = `#${String(job.number)}: ${messageOf(error)}`;
      })
      .finally(() => {
        this.running.delete(job.number);
        this.endedWhileReading.add(job.number);
        this.options.onChange();
        void this.refresh();
      });
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
