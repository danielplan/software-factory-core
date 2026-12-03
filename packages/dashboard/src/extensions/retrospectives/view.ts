// What the Retrospectives page shows, worked out from what the server
// sends: the findings in three groups (to look at, sent, dismissed) and,
// for one to look at, which ways it can go. Kept apart from the components
// so it is checked on its own.

import type {
  Finding,
  RetrospectivesView,
} from "../../api/schemas/retrospectives.ts";

export type Groups = { open: Finding[]; sent: Finding[]; dismissed: Finding[] };

export function groupsOf(view: RetrospectivesView): Groups {
  return {
    open: view.findings.filter((one) => one.status === "new"),
    sent: view.findings.filter((one) => one.status === "sent"),
    dismissed: view.findings.filter((one) => one.status === "dismissed"),
  };
}

export type Way = "factory" | "app";

// Where a finding to look at can be sent: where the kobold put it, or
// either when it was not sure; never to the app while Signals is not there.
export function waysOf(finding: Finding, signals: boolean): Way[] {
  const ways: Way[] =
    finding.where === "unsure" ? ["factory", "app"] : [finding.where];
  return ways.filter((way) => way !== "app" || signals);
}

// The line under the title: what is going on now, or when it last looked.
export type Status =
  | { kind: "looking" }
  | { kind: "never" }
  | { kind: "looked"; at: string; waiting: number };

export function statusOf(view: RetrospectivesView): Status {
  if (view.looking) return { kind: "looking" };
  if (!view.lastLook) return { kind: "never" };
  return { kind: "looked", at: view.lastLook, waiting: view.waiting };
}
