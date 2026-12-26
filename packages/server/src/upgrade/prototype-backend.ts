// 0.16.8: a prototype runs on the product's real backend, with only what is
// new mocked. The start command is the project's own, so the upgrade cannot
// write it: it says so in a line.

import { companyOf } from "./company-of.ts";

export function prototypeBackendSaid({ root }: { root: string }): {
  done: string[];
  left: string[];
} {
  const prototype = companyOf(root).prototype;
  if (!prototype || prototype.start.includes("FACTORY_MOCKS_URL"))
    return { done: [], left: [] };
  return {
    done: [],
    left: [
      [
        "A prototype can now run on your product's real backend.",
        "If it has one, make `prototype.start` (factory/factory.json) start it in the copy on the copy's own data,",
        "point the app's backend address at $FACTORY_MOCKS_URL and print FACTORY_BACKEND_URL=<the backend's address>.",
        "Without that line the whole backend is mocked, as before.",
      ].join(" "),
    ],
  };
}
