// What the conversations with Doodle are given (talks.ts).

import type { Claude, KobbleStore, Refusal } from "@software-factory/core";

import type { StartBrowser } from "./doodle-browser.ts";
import type { CardSources } from "./talk-card.ts";
import type { PageReading } from "./web-pages.ts";
import type { ExplorationWorlds } from "./worlds.ts";

export type TalksOptions = {
  claude: Claude;
  project: string;
  // The factory's folder: its products, for the kobold's picture of them.
  root?: string;
  store: () => KobbleStore;
  // The made-up worlds the explorations' prototypes share.
  worlds: ExplorationWorlds;
  // A browser for the kobold to try the prototypes in; none: it only reads.
  browser?: StartBrowser;
  // What Doodle's permissions refused in a turn of this exploration.
  refused?: (id: string, refused: Refusal[]) => void;
  onChange: () => void;
} & CardSources &
  PageReading;
