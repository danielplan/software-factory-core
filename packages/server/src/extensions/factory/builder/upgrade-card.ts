// An upgrade card from an earlier Kobble ("Upgrade Kobble to 0.15.0"):
// Kobble used to ask the builder for its upgrade with a card; it now opens
// the upgrade's pull request itself. A card like that still on a board,
// asking for a release the project's main already has or has passed, is
// done already: the builder says so and moves it to Done, instead of a
// conversation to find out or, worse, pinning the older release again.

import { compareVersions } from "@software-factory/core";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const UPGRADE_CARD = /^Upgrade Kobble to (\d+\.\d+\.\d+)$/;
const PINNED = /#release-(\d+\.\d+\.\d+)$/;

// The release the copy's package.json pins Kobble at, or null.
function pinnedIn(copy: string): string | null {
  const file = join(copy, "package.json");
  if (!existsSync(file)) return null;
  try {
    const data = JSON.parse(readFileSync(file, "utf8")) as Record<
      string,
      Record<string, string> | undefined
    >;
    const pin =
      data.optionalDependencies?.["software-factory"] ??
      data.devDependencies?.["software-factory"] ??
      data.dependencies?.["software-factory"];
    return pin ? (PINNED.exec(pin)?.[1] ?? null) : null;
  } catch {
    return null;
  }
}

// What the builder says on an upgrade card the copy (on the newest main)
// has already, or null when the card is not one or still has work.
export function upgradeDoneAlready(title: string, copy: string): string | null {
  const asked = UPGRADE_CARD.exec(title.trim())?.[1];
  if (!asked) return null;
  const pinned = pinnedIn(copy);
  if (!pinned || compareVersions(pinned, asked) < 0) return null;
  const newer =
    pinned === asked ? "" : `, newer than the ${asked} this card asks for`;
  return `Nothing to change: main already pins Kobble ${pinned}${newer}. Kobble now opens its upgrades as pull requests by itself, so this card is done.`;
}
