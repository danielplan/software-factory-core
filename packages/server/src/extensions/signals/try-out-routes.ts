// The routes of Sieve's try-outs: Try it out (and Try again), Stop, adding a
// bug Sieve found on the way as a signal, and a result's pictures.

import { extname } from "node:path";

import { tryOutShotFile } from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { kept } from "../../kobble/records.ts";
import type { Host } from "../../plugs/extension.ts";
import { Refused } from "../../refused.ts";
import type { TryOuts } from "./try-out.ts";

const PICTURE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export function tryOutRoutes(
  host: Host,
  tries: TryOuts,
): Record<string, Route> {
  const changing =
    (act: Route): Route =>
    async (body, url) => {
      const answer = await kept(() => act(body, url));
      host.changed("signals");
      return answer;
    };
  const group = (body: unknown) => field(body, "group");
  return {
    "POST /api/kobble/signals/group/tryout": changing((body) => ({
      tryOut: tries.start(group(body)),
    })),
    "POST /api/kobble/signals/group/tryout/stop": changing((body) => {
      tries.stop(group(body));
      return {};
    }),
    "POST /api/kobble/signals/group/tryout/add": changing((body) => ({
      signal: tries.add(group(body), field(body, "other")),
    })),
    "GET /api/kobble/signals/tryout/shot": (_body, url) => {
      const file = tryOutShotFile(
        host.store().root,
        asked(url, "group", "thing"),
        asked(url, "name", "picture"),
      );
      if (!file) throw new Refused("There is no such picture.");
      return new FileAnswer(file, PICTURE_TYPES[extname(file)] ?? "image/png");
    },
  };
}
