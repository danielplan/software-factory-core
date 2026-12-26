// Looking back's routes: what was found while a card was built, and the
// switch in the settings: whether what is Kobble's own goes to its makers.
// Like every button, a POST is answered only from the factory's page.

import { on } from "../../../asked.ts";
import type { Route } from "../../../http.ts";
import type { LookingBack } from "./looking-back.ts";

export function lookingBackRoutes(
  lookingBack: LookingBack,
): Record<string, Route> {
  return {
    "GET /api/kobble/looking-back": (_body, url) => {
      const card = Number(url.searchParams.get("card"));
      return lookingBack.view(Number.isInteger(card) && card > 0 ? card : null);
    },
    "POST /api/kobble/looking-back/send-to-kobble": (body) => {
      lookingBack.setSends(on(body));
      return { on: on(body) };
    },
  };
}
