// Short words for what a pretend Try it saw: lines its page ticks.

export type Seen = {
  promise: string;
  verdict: "proven" | "not-proven";
  why?: string;
};

export type Found = { promises: Seen[] };

export const proven = (promise: string, over: Partial<Seen> = {}): Seen => ({
  promise,
  verdict: "proven",
  ...over,
});

export const notProven = (
  promise: string,
  why: string,
  over: Partial<Seen> = {},
): Seen => ({ promise, verdict: "not-proven", why, ...over });

export const checkOf = (promises: Seen[]): Found => ({ promises });

export const linesOf = ({ promises }: Found): string =>
  promises.map(lineOf).join("\n");

function lineOf({ promise, verdict, why }: Seen): string {
  const tick = verdict === "proven" ? "x" : " ";
  const under = why ? `\n  ${why}` : "";
  return `- [${tick}] ${promise}${under}`;
}
