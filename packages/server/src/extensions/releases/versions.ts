// The version the code says, kept a short while: reading it asks the code
// host for two files, and the page is read often (each time it opens, and
// after every change it is told of). Shipping always reads it again.

import type { CodeVersions } from "./numbers.ts";
import type { Releases } from "./product-releases.ts";

const VERSIONS_KEPT_MS = 60_000;

type Kept = {
  repository: string;
  at: number;
  versions: Promise<CodeVersions>;
};

export function keptVersions() {
  let kept: Kept | null = null;
  return (repository: string, releases: Releases, fresh: boolean) =>
    (): Promise<CodeVersions> => {
      const at = Date.now();
      const before = kept;
      if (
        !fresh &&
        before?.repository === repository &&
        at - before.at < VERSIONS_KEPT_MS
      )
        return before.versions;
      const one: Kept = { repository, at, versions: releases.declared() };
      kept = one;
      // A read that failed is not kept.
      one.versions.catch(() => {
        if (kept === one) kept = null;
      });
      return one.versions;
    };
}
