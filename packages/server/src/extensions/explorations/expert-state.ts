// What the Expert found about an exploration, in expert.json beside its plan:
// each finding with what became of it, and whether the whole plan was read
// once (core's expert-findings.ts). What nobody settled is written into the
// plan as it is sent, left to the builder.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import {
  type ExpertState,
  expertStateSchema,
  type ExpertFinding,
  isOpenFinding,
  type KobbleStore,
} from "@software-factory/core";

import { LEFT_TO_BOLT } from "../../cards/readiness.ts";
import { logged } from "../../kobble/logged-store.ts";
import { changed, planNow, quoted, savePlan } from "./plan-text.ts";

// How a finding was settled when the team answered in words of their own.
export const OWN_WORDS = "answered in their own words";

const fileOf = (store: KobbleStore, id: string) =>
  join(store.root, "explorations", id, "expert.json");

export function expertStateOf(store: KobbleStore, id: string): ExpertState {
  const file = fileOf(store, id);
  const none: ExpertState = { findings: [] };
  if (!existsSync(file)) return none;
  try {
    const parsed = expertStateSchema.safeParse(
      JSON.parse(readFileSync(file, "utf8")),
    );
    return parsed.success ? parsed.data : none;
  } catch {
    return none;
  }
}

export function saveExpertState(
  store: KobbleStore,
  id: string,
  state: ExpertState,
): void {
  const file = fileOf(store, id);
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(temporary, file);
}

export const findingOf = (store: KobbleStore, id: string, finding: string) =>
  expertStateOf(store, id).findings.find((one) => one.id === finding);

// New findings kept, each with its number.
export function keepFindings(
  store: KobbleStore,
  id: string,
  found: Omit<ExpertFinding, "id">[],
): ExpertFinding[] {
  const state = expertStateOf(store, id);
  const added = found.map((one, at) => ({
    ...one,
    id: `F-${String(state.findings.length + at + 1)}`,
  }));
  saveExpertState(store, id, {
    ...state,
    findings: [...state.findings, ...added],
  });
  return added;
}

// What became of one finding, also in the usage log.
export function setFinding(
  store: KobbleStore,
  id: string,
  finding: string,
  change: Partial<Pick<ExpertFinding, "state" | "how">>,
): void {
  const state = expertStateOf(store, id);
  const before = state.findings.find((one) => one.id === finding);
  if (!before) return;
  if (before.state === change.state && change.how === undefined) return;
  saveExpertState(store, id, {
    ...state,
    findings: state.findings.map((one) =>
      one.id === finding ? { ...one, ...change } : one,
    ),
  });
  logged(store, id, () => [
    {
      event: "expert-finding",
      finding,
      kind: before.kind,
      outcome: change.state ?? before.state,
      ...(change.how ? { how: change.how } : {}),
    },
  ]);
}

// What is open and goes to the builder with the plan.
export const openFindings = (store: KobbleStore, id: string): ExpertFinding[] =>
  expertStateOf(store, id).findings.filter(
    (one) => isOpenFinding(one) && !one.written,
  );

// Written into the plan as it is sent: plain statements of what is open,
// never word for word what somebody said.
export function leaveToBolt(store: KobbleStore, id: string): string[] {
  const open = openFindings(store, id);
  if (open.length === 0) return [];
  const heard = store.get("explorations", id)?.heard.map((one) => one.text);
  const lines = open.map((one) => one.bolt);
  const points = quoted(lines.join("\n"), heard ?? [])
    ? "What the Expert raised and nobody settled, in the talk."
    : lines.map((one) => `- ${one}`).join("\n");
  savePlan(
    store,
    id,
    changed(planNow(store, id), {
      part: "behind",
      text: `${LEFT_TO_BOLT}\n\n${points}`,
    }),
    "kobold",
  );
  for (const one of open) setFinding(store, id, one.id, { state: "left" });
  const state = expertStateOf(store, id);
  const written = new Set(open.map((one) => one.id));
  saveExpertState(store, id, {
    ...state,
    findings: state.findings.map((one) =>
      written.has(one.id) ? { ...one, written: true } : one,
    ),
  });
  return lines;
}
