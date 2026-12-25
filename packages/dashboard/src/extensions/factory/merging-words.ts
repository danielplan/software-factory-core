// What a card being merged says, in a line. Apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import type { FactoryCard } from "../../api/schemas/factory.ts";

export function mergingWords(
  { phase, files, after, resolve }: NonNullable<FactoryCard["merging"]>,
  t: TFunction,
): string {
  if (phase !== "waiting") {
    if (phase === "settling" && files)
      return t("factory.merging.settlingFiles", { count: files });
    return t(`factory.merging.${phase}`);
  }
  if (after === undefined)
    return t(
      resolve
        ? "factory.merging.waitingResolve"
        : "factory.merging.waitingMerge",
    );
  return t(
    resolve ? "factory.merging.resolvesAfter" : "factory.merging.mergesAfter",
    { card: after },
  );
}
