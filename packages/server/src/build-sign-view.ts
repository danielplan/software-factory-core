// The builder's status on a card in Building, the same on every computer
// that reads the board (builder/build-sign.ts): what it is doing, whether
// it waits for the owner or is stuck, and where it is built.
export type BuildSign = {
  state: "building" | "asks" | "paused" | "held" | "stuck" | "no-sign";
  // The step it is in (building only), and the session of a long step.
  step: string | null;
  session: { n: number; of: number } | null;
  // When a pause ends (paused only).
  until: string | null;
  // Why it pauses (paused only; none in a pause written before the reason
  // was kept): the page says it in its own words.
  reason:
    | "usage-limit"
    | "github-slow"
    | "github-limit"
    | "claude-unreachable"
    | "disk-full"
    | "folder-busy"
    | "tool-missing"
    | "try-again"
    | null;
  // Where it is built: this computer, or another (its name, when it said,
  // and the account it builds as).
  here: boolean;
  computer: string | null;
  account: string | null;
  // Since when it is in this state, and its last sign of life.
  since: string | null;
  last: string | null;
};

// Where a card was last started: this computer, or another (its name, when
// it said, and the account it builds as). A card in To do shows it.
export type StartedOn = Pick<BuildSign, "here" | "computer" | "account">;
