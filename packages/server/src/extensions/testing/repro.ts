// A bug's reproduction (core's repro.ts): the test's moments up to the
// bug's, from the diary, each with what the recorder kept at it.

import type {
  PersonaTest,
  Repro,
  ReproRequest,
  TestStep,
} from "@software-factory/core";

import type { Recorded } from "./recorder.ts";

export type Recording = (moment: number) => Recorded;

export function reproOf(
  test: PersonaTest,
  of: { steps: TestStep[]; recording: Recording; address: string },
  at: number,
): Repro | null {
  // Only the moments of the one who ran into it.
  const whose = of.steps[at - 1]?.persona;
  const upTo = of.steps
    .slice(0, at)
    .map((step, index) => ({ step, number: index + 1 }))
    .filter(({ step }) => step.persona === whose);
  const moments = upTo.map(({ step, number }) => {
    const kept = of.recording(number);
    return {
      number,
      day: step.day,
      did: step.did,
      expected: step.expected,
      asExpected: step.asExpected,
      ...(step.note ? { note: step.note } : {}),
      shot: step.shot ?? null,
      actions: kept.actions,
      requests: kept.requests,
      errors: kept.errors,
    };
  });
  if (of.steps.length < at) return null;
  const person = test.others?.find((one) => one.persona === whose);
  return {
    version: 1,
    test: test.id,
    at,
    app: {
      address: of.address,
      on: test.on,
      locale: person?.locale ?? test.locale ?? null,
      timeZone: person?.timeZone ?? test.timeZone ?? null,
    },
    moments,
  };
}

// The failed requests over all the moments, for the analyst: "Moment 5:
// POST /api/save → 400: {…}".
export function failedRequests(
  steps: TestStep[],
  recording: Recording,
): string[] {
  return steps.flatMap((_, index) =>
    recording(index + 1).requests.map(
      (request: ReproRequest) =>
        `Moment ${String(index + 1)}: ${request.method} ${request.url} → ${String(request.status)}: ${request.body.slice(0, 300)}`,
    ),
  );
}
