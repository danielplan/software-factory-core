// The Retrospectives page's routes: what was found, looking back now,
// sending a finding to Kobble or as the app's signal, dismissing one (and
// bringing it back), and whether the factory's findings go to Kobble by
// themselves. Like every button, a POST is answered only from the
// factory's page.

import { field, on } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import type { Retrospectives } from "./retrospectives.ts";

export function retrospectivesRoutes(
  retrospectives: Retrospectives,
): Record<string, Route> {
  return {
    "GET /api/kobble/retrospectives": () => retrospectives.view(),
    // Looks back in the background; the page hears when it is done.
    "POST /api/kobble/retrospectives/look": () => {
      void retrospectives.lookBack().catch(() => undefined);
      return { looking: true };
    },
    "POST /api/kobble/retrospectives/send": async (body) => {
      const to = field(body, "to");
      if (to !== "factory" && to !== "app")
        throw new Refused(
          "Say whether it goes to Kobble or to the app's signals.",
        );
      return { finding: await retrospectives.send(field(body, "id"), to) };
    },
    "POST /api/kobble/retrospectives/dismiss": (body) => ({
      finding: retrospectives.dismiss(field(body, "id")),
    }),
    "POST /api/kobble/retrospectives/restore": (body) => ({
      finding: retrospectives.restore(field(body, "id")),
    }),
    "POST /api/kobble/retrospectives/send-to-kobble": (body) => {
      retrospectives.setSendToKobble(on(body));
      return { on: on(body) };
    },
  };
}
