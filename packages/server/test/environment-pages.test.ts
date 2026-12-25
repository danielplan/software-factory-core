import assert from "node:assert/strict";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";

// Kobble opens on its own environment (examples/acme) and every page it has
// answers with the company's data: a factory a few weeks old.

test("every page of Kobble loads on the environment with Acme's data", async () => {
  const env = await inEnvironment();
  try {
    const state = await env.read<{
      mode: string;
      company: { name: string; tracker: string };
      products: { id: string; kind: string }[];
      problems: string[];
      onboarding: boolean;
      settings: unknown[];
      parts: { id: string }[];
    }>("/api/state");
    // System and Settings: the company, its two products made from their
    // kits, and the settings every extension keeps.
    assert.equal(state.mode, "factory");
    assert.equal(state.company.name, "Acme");
    assert.deepEqual(
      state.products.map((product) => [product.id, product.kind]),
      [
        ["orders", "nestjs-backend"],
        ["shop", "react-web-app"],
      ],
    );
    assert.deepEqual(state.problems, []);
    assert.ok(state.settings.length > 0);
    assert.deepEqual(
      state.parts.map((part) => part.id).sort((a, b) => a.localeCompare(b)),
      ["orders", "shop"],
    );

    // Home.
    const home = await env.read<{ blocks: Record<string, unknown> }>(
      "/api/home",
    );
    assert.ok(Object.keys(home.blocks).length > 0);

    // Signals: from every source, the new ones listed.
    const sources = new Set(env.store.all("signals").map((s) => s.source));
    assert.deepEqual(
      [...sources].sort((a, b) => a.localeCompare(b)),
      ["app", "backlog", "errors", "feedback", "test", "usage"],
    );
    const signals = await env.read<{ signals: { id: string }[] }>(
      "/api/kobble/signals",
    );
    assert.ok(signals.signals.length >= 6);

    // Explorations: open and done, with a drawing and a prototype.
    const explorations = await env.read<Record<string, { id: string }[]>>(
      "/api/kobble/explorations",
    );
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(explorations).map(([group, list]) => [
          group,
          list.map((one) => one.id),
        ]),
      ),
      {
        exploring: ["X-1", "X-2", "X-3", "X-6"],
        done: ["X-4", "X-5"],
      },
    );
    const done = await env.read<{
      board: { things: { kind: string }[] };
    }>("/api/kobble/exploration?id=X-4");
    const kinds = done.board.things.map((thing) => thing.kind);
    assert.ok(kinds.includes("drawing") && kinds.includes("prototype"));
    // The Board gallery opens like any exploration, with its cards.
    const gallery = await env.read<{
      board: { things: { kind: string }[] };
    }>("/api/kobble/exploration?id=X-6");
    assert.deepEqual(
      [...new Set(gallery.board.things.map((thing) => thing.kind))].sort(
        (a, b) => a.localeCompare(b),
      ),
      ["card", "choice", "diagram", "drawing", "idea", "note", "prototype"],
    );

    // Factory: a card in every stage of the board.
    const factory = await env.read<{
      connected: boolean;
      stuck: unknown[];
      columns: { id: string; cards: { number: number }[] }[];
    }>("/api/kobble/factory");
    assert.equal(factory.connected, true);
    assert.deepEqual(
      Object.fromEntries(
        factory.columns.map((column) => [
          column.id,
          column.cards.map((card) => card.number),
        ]),
      ),
      {
        todo: [48, 49],
        building: [46, 47],
        review: [44, 45],
        // Done shows the newest first.
        done: [43, 42, 41],
      },
    );
    const card = await env.read<{ title: string }>(
      "/api/kobble/factory/card?number=44",
    );
    assert.equal(card.title, "Show the delivery day in the basket");

    // Personas and tests.
    const personas = await env.read<{ personas: { id: string }[] }>(
      "/api/kobble/personas",
    );
    assert.deepEqual(
      personas.personas.map((one) => one.id).sort((a, b) => a.localeCompare(b)),
      ["bruno", "mia", "noah"],
    );
    const tests = await env.read<{ tests: unknown[] }>("/api/kobble/testing");
    assert.equal(tests.tests.length, 3);
  } finally {
    await env.close();
  }
});

test("a sketch on the page takes the Shop's look, fonts without their quote marks", async () => {
  const env = await inEnvironment();
  try {
    const page = await env.read<{ look: Record<string, string> }>(
      "/api/kobble/exploration?id=X-3",
    );
    assert.equal(
      page.look["--font-body"],
      "Inter Variable, Segoe UI, system-ui, sans-serif",
    );
    assert.equal(page.look["--primary"], "#2f6b3f");
  } finally {
    await env.close();
  }
});
