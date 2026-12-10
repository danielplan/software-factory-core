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

// GitHub's words for a limit reached: the hourly one (REST or GraphQL) or
// the one for too many questions in a short time.
const LIMIT_WORDS =
  /rate limit (already )?exceeded|secondary rate limit|graphql_rate_limit|abuse detection/i;

export function overLimit(text: string): boolean {
  return LIMIT_WORDS.test(text);
}

// The code host did not answer in time (a slow network, or GitHub slow
// for a moment): asking again a little later usually works, and a change
// asked for may have been made anyway.
export class Slow extends Refused {}

// Refused when any value was, each with why.
export function refuseAny(refused: Record<string, string>): void {
  const wrong = Object.entries(refused).map(([key, why]) => `${key}: ${why}`);
  if (wrong.length > 0) throw new Refused(wrong.join(" · "));
}
