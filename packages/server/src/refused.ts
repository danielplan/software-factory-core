// A request the server will not do, with why in plain words (answered 409).
export class Refused extends Error {}

// What was asked for is not there (an exploration, a persona or a test that
// is gone): refused like any request, answered 404, so the page can say
// "there's no page here" and not show a problem.
export class NotFound extends Refused {}

// How the server answers a request that threw: 404 for what is gone, 409
// for a refusal, 500 for anything else.
export function statusOf(error: unknown): 404 | 409 | 500 {
  if (error instanceof NotFound) return 404;
  return error instanceof Refused ? 409 : 500;
}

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

// GitHub's words for a hiccup on its side or on the way there: an error
// page (500, 502, 503, 504), a query it could not finish, or a connection
// that dropped (a TLS handshake that timed out, a lookup that failed, a
// wake from sleep). Asking again a little later usually works, like a late
// answer.
const HICCUP_WORDS = new RegExp(
  [
    String.raw`HTTP 50[0234]\b`,
    "Internal Server Error",
    "Gateway Time-?out",
    "Bad Gateway",
    "Service Unavailable",
    "Something went wrong while executing your query",
    String.raw`error connecting to api\.github\.com`,
    String.raw`Could not resolve host: (api\.)?github\.com`,
    String.raw`Failed to connect to (api\.)?github\.com`,
    "connection reset by peer",
    "unexpected EOF",
    "TLS handshake timeout",
    String.raw`dial tcp [^\n]*(i/o timeout|no such host|network is unreachable)`,
    "context deadline exceeded",
    "net/http: request canceled",
  ].join("|"),
  "i",
);

export function hiccup(text: string): boolean {
  return HICCUP_WORDS.test(text) || gitHiccup(text);
}

// The same hiccup in git's own words, when it fetches from or pushes to
// GitHub: an error page (500, 502, 503, 504) or GitHub out of reach. Only
// git's phrasing, so a push whose hooks print a product's own "Bad
// Gateway" (a test of an error page) stays a refusal.
const GIT_HICCUP_WORDS = new RegExp(
  [
    String.raw`The requested URL returned error: 50[0234]\b`,
    String.raw`RPC failed; HTTP 50[0234]\b`,
    String.raw`unable to access '[^']*github\.com[^']*': (Failed to connect|Could not resolve host|Operation timed out|Connection timed out|Recv failure|Empty reply)`,
    String.raw`ssh: connect to host github\.com`,
    "kex_exchange_identification",
    "remote: Internal Server Error",
  ].join("|"),
  "i",
);

// GitHub hanging up on a connection left silent. A hook that refuses a push
// may print the same words, and then git adds that it failed to push.
const HUNG_UP = /Connection to github\.com closed by remote host/i;
const PUSH_REFUSED = /failed to push some refs/;

export function gitHiccup(text: string): boolean {
  if (GIT_HICCUP_WORDS.test(text)) return true;
  return HUNG_UP.test(text) && !PUSH_REFUSED.test(text);
}

// The code host did not answer in time (a slow network, or GitHub slow
// for a moment): asking again a little later usually works, and a change
// asked for may have been made anyway.
export class Slow extends Refused {}

// Refused when any value was, each with why.
export function refuseAny(refused: Record<string, string>): void {
  const wrong = Object.entries(refused).map(([key, why]) => `${key}: ${why}`);
  if (wrong.length > 0) throw new Refused(wrong.join("; "));
}
