// The company file's prototype commands.

import { Refused } from "../refused.ts";
import { companyOf } from "./copies.ts";

// None when it names none or cannot be read.
export function prototypeSetup(root: string) {
  try {
    return companyOf(root).prototype ?? null;
  } catch (error) {
    if (error instanceof Refused) return null;
    throw error;
  }
}
