// A button's route on the Signals page: what it changed is told to the page;
// a record that does not fit is refused with why.

import type { Route } from "../../http.ts";
import { kept } from "../../kobble/records.ts";
import type { Host } from "../../plugs/extension.ts";

export function changingOf(host: Host) {
  return (act: Route): Route =>
    async (body, url) => {
      const answer = await kept(() => act(body, url));
      host.changed("signals");
      return answer;
    };
}
