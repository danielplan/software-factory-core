import assert from "node:assert/strict";
import { test } from "node:test";

import type { KobbleStore } from "@software-factory/core";

import { boardRoutes } from "../src/extensions/explorations/board-routes.ts";
import { expertRoutes } from "../src/extensions/explorations/expert-routes.ts";
import { versionRoutes } from "../src/extensions/explorations/version-routes.ts";

// A sent exploration's board and plan stay, read only.

const asIs = (act: (body: unknown) => unknown) => act as never;

for (const status of ["handed-off", "dropped"]) {
  test(`a ${status} exploration's board and plan cannot be changed`, async () => {
    const store = () =>
      ({ get: () => ({ id: "X-1", status }) }) as unknown as KobbleStore;
    const routes = {
      ...boardRoutes(store, asIs, {} as never, {} as never),
      ...versionRoutes(store, asIs, {} as never),
      ...expertRoutes(store, asIs, () => ({}) as never),
    };
    const changes = [
      "board",
      "plan",
      "picture",
      "file",
      "mine",
      "go-back",
      "expert/do",
      "expert/keep",
    ];
    for (const path of changes) {
      const route = routes[
        `POST /api/kobble/explorations/${path}`
      ] as unknown as (body: unknown) => unknown;
      await assert.rejects(
        async () => route({ id: "X-1", point: "p", key: "A", commit: "c" }),
        new RegExp(`X-1 is ${status} already`),
        path,
      );
    }
  });
}
