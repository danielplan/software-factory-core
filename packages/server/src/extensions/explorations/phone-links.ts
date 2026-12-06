// A prototype on the owner's phone follows the board: the phone's address
// (its QR code, variant-phones.ts) carries a link to this prototype, and the
// app in prototype mode asks the factory, over and over, which variant to
// show. "Show on your phone" on a variant's box changes it, and the phone
// switches in place. Each prototype has one link code, made when its phone
// address is first shown and kept while the factory runs; nothing of it is
// stored. The code is the phone's only key: it reaches this prototype's
// link and nothing else (answers.ts).

import { randomBytes, timingSafeEqual } from "node:crypto";

// A phone counts as linked while it asked within this time.
const SEEN_WITHIN_MS = 40_000;
// How long one question of a phone is held open when nothing changes.
export const HOLD_MS = 25_000;

type Phone = { name: string; seen: number };

type Link = {
  exploration: string;
  key: string;
  code: string;
  // The variant the phones show; none until one is chosen or opened.
  shows: string | null;
  // Counts each change of `shows`, so a phone knows whether it has the last.
  turn: number;
  phones: Map<string, Phone>;
  waiting: Set<() => void>;
};

// What the board shows of a prototype's link.
export type PhoneLinkView = {
  shows: string | null;
  // The names of the phones that follow it now.
  phones: string[];
};

// What a phone is told: the variant to show, and the turn it belongs to.
export type PhoneAnswer = { variant: string | null; turn: number };

export class PhoneLinks {
  private readonly links = new Map<string, Link>();
  // Where the server listens (…/api).
  private base = "";
  private readonly onChange: () => void;
  private readonly now: () => number;

  constructor(onChange: () => void, now: () => number = Date.now) {
    this.onChange = onChange;
    this.now = now;
  }

  serveAt(base: string): void {
    this.base = base;
  }

  // Where a phone on the network reaches a link: this computer's address
  // on the network, told only when the factory lets its devices in
  // (FACTORY_LAN_HOST, app/reach.ts); none otherwise.
  addressOf(code: string): string | null {
    const host = process.env.FACTORY_LAN_HOST;
    if (!host || !this.base) return null;
    const address = new URL(`${this.base}/kobble/explorations/phone/${code}`);
    address.hostname = host;
    return address.toString();
  }

  // The prototype's link code, made the first time.
  codeOf(exploration: string, key: string): string {
    const name = nameOf(exploration, key);
    const known = this.links.get(name);
    if (known) return known.code;
    const code = randomBytes(12).toString("base64url");
    this.links.set(name, {
      exploration,
      key,
      code,
      shows: null,
      turn: 0,
      phones: new Map(),
      waiting: new Set(),
    });
    return code;
  }

  // The link a phone gave the code of; none for a code not given out.
  private byCode(code: string): Link | null {
    for (const link of this.links.values())
      if (same(code, link.code)) return link;
    return null;
  }

  // Whether a phone's code belongs to a prototype.
  knows(code: string): boolean {
    return this.byCode(code) !== null;
  }

  // The board's view of a prototype's link; none while no phone follows it.
  view(exploration: string, key: string): PhoneLinkView | null {
    const link = this.links.get(nameOf(exploration, key));
    if (!link) return null;
    const since = this.now() - SEEN_WITHIN_MS;
    const phones = [...link.phones.values()]
      .filter((one) => one.seen >= since)
      .map((one) => one.name);
    return phones.length > 0 ? { shows: link.shows, phones } : null;
  }

  // The board: show this variant on the prototype's phones.
  show(exploration: string, key: string, variant: string): void {
    const link = this.links.get(nameOf(exploration, key));
    if (link) this.change(link, variant);
  }

  // A phone opened the prototype on a variant (it scanned that variant's
  // code): its phones show that one now.
  opened(code: string, variant: string, phone: string, name: string): void {
    const link = this.byCode(code);
    if (!link) return;
    this.seen(link, phone, name);
    if (/^[A-Za-z0-9]{1,8}$/.test(variant)) this.change(link, variant);
  }

  // A phone asks which variant to show. Answered at once when the board
  // changed it since the turn the phone has, otherwise when it changes or
  // after a while (the phone asks again).
  async ask(
    code: string,
    turn: number,
    phone: string,
    name: string,
    hold = HOLD_MS,
  ): Promise<PhoneAnswer | null> {
    const link = this.byCode(code);
    if (!link) return null;
    this.seen(link, phone, name);
    if (link.turn === turn) {
      await new Promise<void>((done) => {
        const wake = () => {
          clearTimeout(timer);
          link.waiting.delete(wake);
          done();
        };
        const timer = setTimeout(wake, hold);
        link.waiting.add(wake);
      });
      this.seen(link, phone, name);
    }
    return { variant: link.shows, turn: link.turn };
  }

  // Every phone that waits is answered now (the factory stops).
  close(): void {
    for (const link of this.links.values())
      for (const wake of [...link.waiting]) wake();
  }

  private change(link: Link, variant: string): void {
    if (link.shows === variant) return;
    link.shows = variant;
    link.turn += 1;
    for (const wake of [...link.waiting]) wake();
    this.onChange();
  }

  // A phone new to the link (or back after a while) shows on the board.
  private seen(link: Link, phone: string, name: string): void {
    const before = link.phones.get(phone);
    const fresh =
      !before ||
      before.seen < this.now() - SEEN_WITHIN_MS ||
      before.name !== name;
    link.phones.set(phone, { name, seen: this.now() });
    if (fresh) this.onChange();
  }
}

function nameOf(exploration: string, key: string): string {
  return `${exploration}/${key}`;
}

function same(given: string, code: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(code);
  return a.length === b.length && timingSafeEqual(a, b);
}
