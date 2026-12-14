// The "This computer" add-on: a factory with no service at all. It fills the
// `tasks` slot with a board kept in the factory's records (cards.ts) and the
// `code` slot with a home for the code on this computer (home.ts): the
// builder pushes there, a merge request stands for a pull request
// (code-host.ts), and merging one merges it into main there. Releases and
// anything else published on GitHub are not made.

import { defineExtension, KobbleStore } from "@software-factory/core";

import { STAGES, type StageMap } from "../../api.ts";
import { readBoard } from "../../connect/board-file.ts";
import { STAGE_COLUMNS } from "../../connect/stages.ts";
import { FileAnswer, type Route } from "../../http.ts";
import {
  addOnRoutes,
  type ExtensionModule,
  type Host,
} from "../../plugs/extension.ts";
import { Refused } from "../../refused.ts";
import { localCards } from "./cards.ts";
import { localCodeHost } from "./code-host.ts";
import { fileOnBranch, makeHome, whatItBrings } from "./home.ts";

export const LOCAL_ID = "local";

// The board as board.json keeps it: the home's folder, and the factory's
// stages as its own columns.
export type LocalBoard = { home: string; label: string; stages: StageMap };

const COLUMNS = Object.fromEntries(
  STAGES.map((stage) => [stage, STAGE_COLUMNS[stage].title]),
) as StageMap;

// The entry board.json keeps for a board on this computer.
export const localBoard = (home: string): LocalBoard => ({
  home,
  label: "*",
  stages: COLUMNS,
});

export function localAddOn(): ExtensionModule {
  return {
    extension: defineExtension({
      id: LOCAL_ID,
      name: "This computer",
      about:
        "Cards and code kept on this computer only, with no account anywhere.",
      core: true,
      tracker: true,
      fills: ["code"],
    }),
    serve: (host) => ({ routes: addOnRoutes(LOCAL_ID, routes(host)) }),
    codeHost: (home, factory) =>
      localCodeHost(home, () => new KobbleStore(factory)),
    tasks: (entry, factory) => ({
      cards: localCards(() => new KobbleStore(factory)),
      repository: (entry as LocalBoard).home,
    }),
  };
}

function routes(host: Host): Record<string, Route> {
  const here = () => {
    const entry = boardOf(host);
    return localCodeHost(entry.home, host.store);
  };
  const numberIn = (value: unknown) => {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1)
      throw new Refused("Say which merge request.");
    return number;
  };
  return {
    "POST /connect": async () => {
      const home = await makeHome(host.project);
      host.connect(localBoard(home));
      return {
        message: "Cards and code are kept on this computer from now on.",
      };
    },
    "GET /request": async (_body, url) => {
      const number = numberIn(url.searchParams.get("number"));
      const request = host.store().get("requests", String(number));
      if (!request)
        throw new Refused(`There is no merge request #${String(number)}.`);
      const brings = await whatItBrings(
        boardOf(host).home,
        request.base,
        request.branch,
      );
      return { ...request, ...brings };
    },
    "GET /file": (_body, url) => {
      const found = fileOnBranch(
        boardOf(host).home,
        url.searchParams.get("branch") ?? "",
        url.searchParams.get("path") ?? "",
      );
      if (!found) throw new Refused("There is no such file on that branch.");
      return new FileAnswer(found.file, found.type);
    },
    "POST /merge": async (body) => {
      await here().merge(numberIn((body as { number?: unknown }).number));
      host.stateChanged();
      return { merged: true };
    },
    "POST /revert": async (body) => {
      await here().revert(numberIn((body as { number?: unknown }).number));
      host.stateChanged();
      return { reverted: true };
    },
  };
}

// The connected board on this computer, or why there is none.
function boardOf(host: Host): LocalBoard {
  const found = readBoard(host.factory)[LOCAL_ID] as LocalBoard | undefined;
  if (!found?.home)
    throw new Refused("Cards and code are not kept on this computer yet.");
  return found;
}
