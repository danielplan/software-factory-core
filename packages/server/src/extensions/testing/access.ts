// Whether Mimic can use the apps, tried once a person presses Start or Check
// again, never by itself: each app is started as a test starts it, opened
// and signed in to as the product's made-up user (`standIns.signIn`), and
// while there is no persona, one person is suggested for each kind of user
// the products name. While a card is being built it waits for that. A test
// that finds an app unusable says so here too.

import {
  type AppAccess,
  type Claude,
  faceFrom,
  type KobbleStore,
  type Product,
  readTestingAccess,
  saveTestingAccess,
  type SuggestedPerson,
  type TestingAccess,
} from "@software-factory/core";
import { z } from "zod";

import { type App, type Browser, browserMcp } from "../../kobble/browser.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import { Refused } from "../../refused.ts";
import { askForTest } from "./ask.ts";
import { accessPrompt, cardFor, peoplePrompt } from "./access-words.ts";
import { answerOf, gettingInGuide } from "./prompts.ts";

export type AccessOptions = {
  claude: Claude;
  cwd: string;
  store: () => KobbleStore;
  personas: () => PersonasPlug | null;
  apps: () => App[];
  app: (product: string | null) => Promise<string>;
  browser: () => Promise<Browser>;
  // What the products say about themselves: who uses them, how to sign in.
  products: () => Product[];
  // A card is being built.
  busy: () => boolean;
  // A card for Bolt, to do now; its number.
  card: (title: string, body: string) => Promise<number>;
  // That card is finished: closed, or in Done.
  cardOver: (card: number) => Promise<boolean>;
  onChange: () => void;
  // How often it looks whether the card is built.
  waitMs?: number;
};

const APP_LIMIT_MS = 5 * 60_000;
const PEOPLE_LIMIT_MS = 3 * 60_000;
const WAIT_MS = 5_000;
const MOST_SUGGESTED = 6;

const triedSchema = z.object({
  state: z.enum(["signed-in", "open", "no-sign-in", "broken"]),
  who: z.string().trim().nullable().optional(),
  why: z.string().trim().nullable().optional(),
});

const peopleSchema = z.object({
  people: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        place: z.string().trim().default(""),
        about: z.string().trim().default(""),
      }),
    )
    .min(1),
});

export class AccessCheck {
  private going: Promise<void> | null = null;
  private waiting = false;
  private stopped = false;
  // The card being made for an app, so a second press makes no second one.
  private readonly making = new Map<string, Promise<number>>();
  private readonly options: AccessOptions;

  constructor(options: AccessOptions) {
    this.options = options;
  }

  private kept(): TestingAccess | null {
    return readTestingAccess(this.options.store().root);
  }

  // What the page shows: null while it was never tried.
  view() {
    const kept = this.kept();
    if (!kept) return null;
    const personas = this.options.personas()?.all() ?? [];
    return {
      running: this.going !== null,
      waiting: this.waiting,
      apps: kept.apps,
      // Suggested only while there is no persona.
      people:
        personas.length === 0
          ? (kept.people?.map((one) => ({ ...one, face: faceFrom(one) })) ??
            null)
          : null,
      peopleProblem: personas.length === 0 ? kept.peopleProblem : null,
    };
  }

  // Tries every app again; while it already does, nothing more.
  start(): void {
    if (this.going) return;
    const before = this.kept();
    this.save({
      apps: this.options.apps().map(({ id, name }) => ({
        id,
        name,
        state: "looking",
        who: null,
        why: null,
        card: before?.apps.find((one) => one.id === id)?.card ?? null,
      })),
      people: null,
      peopleProblem: null,
    });
    this.going = this.tryAll().finally(() => {
      this.going = null;
      this.options.onChange();
    });
  }

  stop(): void {
    this.stopped = true;
  }

  async settled(): Promise<void> {
    await this.going;
  }

  // The suggested people the team kept become personas.
  addPeople(names: string[]): void {
    const personas = this.options.personas();
    if (!personas) throw new Refused("Personas is not installed.");
    if (personas.all().length > 0)
      throw new Refused("There are people already.");
    const kept = (this.kept()?.people ?? []).filter((one) =>
      names.includes(one.name),
    );
    if (kept.length === 0) throw new Refused("Keep at least one person.");
    for (const { name, place, about } of kept)
      personas.add({
        name,
        place,
        about,
        face: faceFrom({ name, place, about }),
      });
  }

  // A card for Bolt for what an app lacks.
  async makeCard(id: string): Promise<number> {
    const app = this.kept()?.apps.find((one) => one.id === id);
    if (!app || (app.state !== "no-sign-in" && app.state !== "broken"))
      throw new Refused("Nothing is missing there.");
    if (app.card !== null) return app.card;
    let making = this.making.get(id);
    if (!making) {
      making = this.newCard(app).finally(() => this.making.delete(id));
      this.making.set(id, making);
    }
    return making;
  }

  private async newCard(app: AppAccess): Promise<number> {
    const { title, body } = cardFor(app);
    const card = await this.options.card(title, body);
    this.change(app.id, { card });
    return card;
  }

  // A test found an app it could not use: the page says so again.
  unusable(
    product: string | null,
    state: "broken" | "no-sign-in",
    why: string | null,
  ): void {
    const apps = this.options.apps();
    const app = product ? apps.find((one) => one.id === product) : apps[0];
    if (!app) return;
    const kept = this.kept() ?? {
      apps: [],
      people: null,
      peopleProblem: null,
    };
    const before = kept.apps.find((one) => one.id === app.id);
    const now: AppAccess = {
      id: app.id,
      name: app.name,
      state,
      who: before?.who ?? this.kindOf(app.id),
      why,
      card: before?.card ?? null,
    };
    this.save({
      ...kept,
      apps: before
        ? kept.apps.map((one) => (one.id === app.id ? now : one))
        : [...kept.apps, now],
    });
  }

  private async tryAll(): Promise<void> {
    await this.untilFree();
    for (const app of this.kept()?.apps ?? []) {
      if (this.stopped) return;
      await this.untilFree();
      const found = await this.tryOne(app.id);
      this.change(app.id, {
        ...found,
        ...((await this.cardDone(app, found.state)) ? { card: null } : {}),
      });
    }
    if ((this.options.personas()?.all().length ?? 0) === 0)
      await this.suggest();
  }

  // Got in, or the card for it is finished and it still fails: the row is
  // free for a new card.
  private async cardDone(
    app: AppAccess,
    state: AppAccess["state"],
  ): Promise<boolean> {
    if (state === "signed-in" || state === "open") return true;
    if (app.card === null) return false;
    // Not readable just now: the card stays.
    return this.options.cardOver(app.card).catch(() => false);
  }

  private async untilFree(): Promise<void> {
    while (!this.stopped && this.options.busy()) {
      if (!this.waiting) {
        this.waiting = true;
        this.options.onChange();
      }
      await new Promise((done) => {
        setTimeout(done, this.options.waitMs ?? WAIT_MS).unref();
      });
    }
    if (this.waiting) {
      this.waiting = false;
      this.options.onChange();
    }
  }

  private async tryOne(
    id: string,
  ): Promise<Pick<AppAccess, "state" | "who" | "why">> {
    let url: string;
    try {
      url = await this.options.app(id);
    } catch (error) {
      return { state: "broken", who: null, why: messageOf(error) };
    }
    let browser: Browser | null = null;
    try {
      browser = await this.options.browser();
      const signIn = this.product(id)?.standIns?.signIn;
      const said = await askForTest(
        this.options.claude,
        this.options.cwd,
        accessPrompt({ url, signIn, users: this.product(id)?.users ?? [] }),
        {
          guide: gettingInGuide(),
          mcp: browserMcp(browser),
          timeLimitMs: APP_LIMIT_MS,
        },
      );
      const read = answerOf(said, triedSchema, "answer");
      const who = read.who || null;
      return {
        state: read.state,
        who: who ?? (read.state === "no-sign-in" ? this.kindOf(id) : null),
        why: read.why || null,
      };
    } catch (error) {
      return { state: "untried", who: null, why: messageOf(error) };
    } finally {
      browser?.close();
    }
  }

  private async suggest(): Promise<void> {
    try {
      const said = await askForTest(
        this.options.claude,
        this.options.cwd,
        peoplePrompt(this.options.products()),
        { guide: gettingInGuide(), timeLimitMs: PEOPLE_LIMIT_MS },
      );
      const { people } = answerOf(said, peopleSchema, "people");
      this.keepPeople(distinct(people).slice(0, MOST_SUGGESTED), null);
    } catch (error) {
      this.keepPeople(null, messageOf(error));
    }
  }

  private keepPeople(
    people: SuggestedPerson[] | null,
    peopleProblem: string | null,
  ): void {
    const kept = this.kept();
    if (kept) this.save({ ...kept, people, peopleProblem });
  }

  private product(id: string): Product | undefined {
    return this.options.products().find((one) => one.id === id);
  }

  // The first kind of user the product names.
  private kindOf(id: string): string | null {
    return this.product(id)?.users[0]?.who ?? null;
  }

  private change(id: string, change: Partial<AppAccess>): void {
    const kept = this.kept();
    if (!kept) return;
    this.save({
      ...kept,
      apps: kept.apps.map((one) =>
        one.id === id ? { ...one, ...change } : one,
      ),
    });
  }

  private save(access: TestingAccess): void {
    saveTestingAccess(this.options.store().root, access);
    this.options.onChange();
  }
}

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const distinct = (people: SuggestedPerson[]) =>
  people.filter(
    (one, at) => people.findIndex((other) => other.name === one.name) === at,
  );
