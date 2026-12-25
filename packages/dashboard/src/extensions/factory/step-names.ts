// A step's name and what it does in the language shown. The steps the core's
// build line brings have words in each language (factory.stage); a step a
// team or an extension adds shows the name and the first sentence it gave.

import type { TFunction } from "i18next";

import type { FlowView } from "../../api/schemas/flow.ts";

// The ids of the core's own steps (server: factory/flow-steps.ts), the ones
// whose words are in the catalogue. Not the line: its steps and their order
// come from the server.

// Steps the line no longer has, still named in the runs that walked them.
export const RETIRED_STEPS = [
  "refactor",
  "record-learnings",
  "check-main",
] as const;

export const CORE_STEPS = [
  "take",
  "sync",
  "resolve-conflicts",
  "implement",
  "check-feature",
  "checks",
  "fix-checks",
  "pull-request",
  "proven",
  "merge",
  ...RETIRED_STEPS,
] as const;

type CoreStep = (typeof CORE_STEPS)[number];

const isCore = (id: string | null): id is CoreStep =>
  id !== null && (CORE_STEPS as readonly string[]).includes(id);

type Named = { id: string | null; name: string };

export function stepName(step: Named, t: TFunction): string {
  return isCore(step.id) ? t(`factory.stage.names.${step.id}`) : step.name;
}

// The first sentence of what a step is about, for a step with no words of
// its own.
export function firstSentence(about: string | null): string | null {
  const first = /^.*?[.!?](?=\s|$)/s.exec(about?.trim() ?? "")?.[0];
  return first ?? (about?.trim() || null);
}

// One sentence on what the step does.
export function stepDoes(
  step: Named & { about: string | null },
  t: TFunction,
): string | null {
  return isCore(step.id)
    ? t(`factory.stage.does.${step.id}`)
    : firstSentence(step.about);
}

// What the step is, for the panel: the core's steps in the language shown,
// any other in all the words it gave.
export function stepAbout(
  step: Named & { about: string | null },
  t: TFunction,
): string | null {
  return isCore(step.id) ? stepDoes(step, t) : step.about;
}

// A step's name as the sign says it (the server's name), in the language
// shown: found on the line by that name.
export function stepNamer(
  flow: FlowView | null | undefined,
  t: TFunction,
): (name: string) => string {
  const all = flow ? [...flow.line, ...flow.fixers] : [];
  return (name) => {
    const found = all.find((one) => one.name === name);
    return found ? stepName(found, t) : name;
  };
}
