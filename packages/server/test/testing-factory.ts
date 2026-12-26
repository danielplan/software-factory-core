// A factory with stand-ins for the app and the browser, for Testing's tests,
// and what its stand-in Mimic writes.

import { cpSync } from "node:fs";
import { join } from "node:path";

import type { Claude } from "@software-factory/core";

import type { TestPlan } from "../src/extensions/testing/plan.ts";
import type { TestPage } from "../src/extensions/testing/views.ts";
import { stage } from "./stage.ts";

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

export const DIARY = {
  steps: [
    {
      time: "19:00",
      did: "Opened the size guide",
      expected: "It shows the sizes",
      asExpected: false,
      note: "Nothing happened.",
      shot: "d1-1.png",
    },
    { did: "Went back", expected: "The shoes again", asExpected: true },
  ],
};

export const NOAH = {
  persona: "noah",
  story: "Noah runs in the mountains and buys his shoes online.",
  locale: "de-DE",
  timeZone: "Europe/Berlin",
  days: [{ title: "Sat", situations: ["11:00 Needs new trail shoes"] }],
};

export const PLAN = {
  app: "office",
  title: "Noah's first week",
  people: [NOAH],
};

export async function testFactory(
  claudeOf: (root: () => string) => Claude,
  app: (product: string | null) => Promise<string> = () =>
    Promise.resolve("http://localhost:5173"),
) {
  let root = "";
  let closed = 0;
  const staged = await stage(
    claudeOf(() => root),
    {},
    undefined,
    [],
    {
      apps: () => [
        { id: "shop", name: "Shop", does: "Where customers order" },
        {
          id: "office",
          name: "Back office",
          does: "Where the team keeps the shop",
        },
      ],
      app,
      browser: () =>
        Promise.resolve({
          url: "http://localhost:9/mcp",
          close: () => {
            closed += 1;
          },
        }),
    },
    // Kobble's own extensions, Testing among them.
    true,
  );
  root = staged.session.createCompany({ name: "Acme", about: "" });
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  const read = async <T>(path: string) =>
    (await (await fetch(`${staged.base}${path}`)).json()) as T;
  const finished = async (id: string) => {
    for (;;) {
      const page = await read<TestPage>(`/api/kobble/testing/test?id=${id}`);
      if (["done", "failed"].includes(page.test.status)) return page;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };
  const start = async (body: unknown) => {
    const response = await staged.post("/api/kobble/testing", body);
    return {
      status: response.status,
      body: (await response.json()) as { test: { id: string }; error: string },
    };
  };
  const close = () => {
    staged.session.close();
    staged.server.close();
  };
  return {
    ...staged,
    root: () => root,
    read,
    finished,
    start,
    close,
    closed: () => closed,
  };
}

export async function plans(
  factory: Awaited<ReturnType<typeof testFactory>>,
  ask: object,
) {
  const response = await factory.post("/api/kobble/testing/plan", ask);
  return (await response.json()) as { plan: TestPlan };
}
