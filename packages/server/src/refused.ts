// A request the server will not do, with why in plain words (answered 409).
export class Refused extends Error {}

// The code host refused because the account asked too much for now (its
// hourly limit): asked again only after `until`, when known.
export class OverLimit extends Refused {
  until: Date | null;
  constructor(message: string, until: Date | null = null) {
    super(message);
    this.until = until;
  }
}

// Refused when any value was, each with why.
export function refuseAny(refused: Record<string, string>): void {
  const wrong = Object.entries(refused).map(([key, why]) => `${key}: ${why}`);
  if (wrong.length > 0) throw new Refused(wrong.join(" · "));
}
