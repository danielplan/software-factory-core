// The company file of a factory folder, or a refusal saying why not.

import { join } from "node:path";

import {
  type Company,
  COMPANY_FILE,
  readCompany,
} from "@software-factory/core";

import { Refused } from "../refused.ts";

export function companyOf(root: string): Company {
  const read = readCompany(join(root, COMPANY_FILE));
  if ("problem" in read) throw new Refused(read.problem);
  return read.company;
}
