// What the Expert learns from the team, kept for the whole factory in
// kobble/reviewers/ (the reviewers' folder, kept as it was): what the team
// decided about its points (decisions.json, only ever added to), the house
// rules (house-rules.json) and whether it jumps in by itself
// (settings.json). Written whole each time, through a file beside it, so a
// half-written file is never read; each change also goes to the usage log
// when it is on.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import {
  type Decision,
  type Decisions,
  decisionsSchema,
  type ExpertSettings,
  expertSettingsSchema,
  type HouseRules,
  houseRulesSchema,
  type KobbleStore,
} from "@software-factory/core";
import { z } from "zod";

import { LoggedStore } from "../../kobble/logged-store.ts";
import {
  decisionEvent,
  expertSettingEvents,
  houseRuleEvents,
  type UsageEvent,
} from "../../kobble/usage-log.ts";
import { Refused } from "../../refused.ts";

const reviewersFile = (store: KobbleStore, name: string) =>
  join(store.root, "reviewers", name);

// What the team decided about the Expert's points, oldest first.
export function decisionsOf(store: KobbleStore): Decisions {
  return readOr(reviewersFile(store, "decisions.json"), decisionsSchema, {
    decisions: [],
  });
}

// One more decision, added at the end; the ones before never change.
export function logDecision(
  store: KobbleStore,
  decision: Omit<Decision, "id" | "at">,
): Decision {
  const now = decisionsOf(store).decisions;
  const added: Decision = {
    id: `D-${String(now.length + 1)}`,
    at: new Date().toISOString(),
    ...decision,
  };
  write(
    reviewersFile(store, "decisions.json"),
    decisionsSchema,
    { decisions: [...now, added] },
    "The decisions",
  );
  logged(store, added.exploration, () => [decisionEvent(added)]);
  return added;
}

// The team's house rules, for every exploration.
export function houseRulesOf(store: KobbleStore): HouseRules {
  return readOr(reviewersFile(store, "house-rules.json"), houseRulesSchema, {
    rules: [],
  });
}

export function saveHouseRules(
  store: KobbleStore,
  rules: HouseRules,
): HouseRules {
  const before = houseRulesOf(store);
  const saved = write(
    reviewersFile(store, "house-rules.json"),
    houseRulesSchema,
    rules,
    "The house rules",
  );
  logged(store, null, () => houseRuleEvents(before, saved));
  return saved;
}

// How the Expert works for this factory; it jumps in by itself unless the
// team switched it off.
export function expertSettingsOf(store: KobbleStore): ExpertSettings {
  return readOr(reviewersFile(store, "settings.json"), expertSettingsSchema, {
    speakUp: true,
  });
}

export function saveExpertSettings(
  store: KobbleStore,
  settings: ExpertSettings,
): ExpertSettings {
  const before = expertSettingsOf(store);
  const saved = write(
    reviewersFile(store, "settings.json"),
    expertSettingsSchema,
    settings,
    "The Expert's settings",
  );
  logged(store, null, () => expertSettingEvents(before, saved));
  return saved;
}

// Also to the usage log, when it is on; it never stops anyone's work.
function logged(
  store: KobbleStore,
  exploration: string | null,
  events: () => UsageEvent[],
): void {
  if (!(store instanceof LoggedStore)) return;
  try {
    store.usage.write(exploration, events());
  } catch {
    // The log must never stop anyone's work.
  }
}

function readOr<T>(file: string, schema: z.ZodType<T>, none: T): T {
  if (!existsSync(file)) return none;
  try {
    const parsed = schema.safeParse(JSON.parse(readFileSync(file, "utf8")));
    return parsed.success ? parsed.data : none;
  } catch {
    return none;
  }
}

function write<T>(
  file: string,
  schema: z.ZodType<T>,
  data: T,
  name: string,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new Refused(`${name} does not fit: ${z.prettifyError(parsed.error)}`);
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(parsed.data, null, 2)}\n`);
  renameSync(temporary, file);
  return parsed.data;
}
