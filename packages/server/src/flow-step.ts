// The builder's flow on a card, as the Factory page draws it: where it is
// on this job (the last one) and the steps it went through before. A step it
// repeats (a session, a round of fixing) says which time it is, of how many.
export type FlowStep =
  | "start"
  | "build"
  | "docs"
  | "main"
  | "settle"
  | "checks"
  | "fix"
  | "push"
  | "pr"
  | "comments";
export type FlowAt = {
  step: FlowStep;
  round: number | null;
  of: number | null;
};
