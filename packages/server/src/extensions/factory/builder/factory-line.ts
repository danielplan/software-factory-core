import { defineExtension, orderFlow } from "@software-factory/core";

import { FACTORY_FLOW } from "../flow-steps.ts";

// Factory's own line, when no other is given.
export const FACTORY_LINE = orderFlow([
  defineExtension({
    id: "factory",
    name: "Factory",
    about: "The board where work is built.",
    flow: FACTORY_FLOW,
  }),
]);
