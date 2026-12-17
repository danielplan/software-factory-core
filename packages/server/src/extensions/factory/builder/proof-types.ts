// What the feature check's proof list holds, as the factory reads it and keeps
// it on the review-ready note (protocol.ts).

// The feature check's proof list, written in the same note:
// <!-- software-factory:proof <JSON, URI-encoded> --> (not-proven.ts).
// Each promise of the card with the check's verdict and its screenshots.
export type ProofPromise = {
  promise: string;
  verdict: "proven" | "not-proven";
  why: string;
  // What a person would look at, in a few words of the product's own (the
  // check's "Look at" line), and how to try it in one or two steps ("Try
  // it"); empty when the check wrote none.
  short: string;
  tryIt: string;
  // What a person should see when it works (the check's "Should see" line),
  // for a step on the card; none in a proof kept before it existed.
  see?: string;
  screenshots: { name: string; url: string }[];
};
export type Proof = { promises: ProofPromise[] };

// One thing a card in Review was not seen to do: what (the short line, else
// the promise), why in a few words, and how to try it.
export type NotSeenItem = {
  what: string;
  why: string;
  tryIt: string;
  see?: string;
};
