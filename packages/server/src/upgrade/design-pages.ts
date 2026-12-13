// 0.15.33: the factory names its product's design pages (`design` in
// factory.json), the ones found in the usual places. A list the team wrote,
// even an empty one, is left as it is.

import { findDesignPages, saveCompany } from "@software-factory/core";

import { companyOf } from "./company-of.ts";

export function designPagesNamed({
  project,
  root,
}: {
  project: string;
  root: string;
}): { done: string[]; left: string[] } {
  const company = companyOf(root);
  const pages = company.design ? [] : findDesignPages(project);
  if (pages.length === 0) return { done: [], left: [] };
  saveCompany(root, { ...company, design: pages });
  return {
    done: [`Named the design pages Doodle reads: ${pages.join(", ")}.`],
    left: [],
  };
}
