// A copy with a feature check's result kept in it, and short words for one.

import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { writeCheck } from "../src/extensions/factory/builder/check-file.ts";
import type {
  CheckedPromise,
  CheckResult,
} from "../src/extensions/factory/builder/check-result.ts";

export const proven = (
  promise: string,
  over: Partial<CheckedPromise> = {},
): CheckedPromise => ({ promise, verdict: "proven", saw: "It.", ...over });

export const notProven = (
  promise: string,
  why: string,
  over: Partial<CheckedPromise> = {},
): CheckedPromise => ({ promise, verdict: "not-proven", why, ...over });

export const checkOf = (
  promises: CheckedPromise[],
  over: Partial<CheckResult> = {},
): CheckResult => ({ promises, ...over });

export function copyWith(result: CheckResult | null): string {
  const copy = mkdtempSync(join(tmpdir(), "check-"));
  mkdirSync(join(copy, "factory", "runs"), { recursive: true });
  if (result) writeCheck(copy, 7, result);
  return copy;
}
