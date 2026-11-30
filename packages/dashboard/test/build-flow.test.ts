import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  flowOf,
  nowIn,
  whereOf,
} from "../src/extensions/factory/build-flow-graph.ts";

const words = (language: string) =>
  (
    JSON.parse(
      readFileSync(
        new URL(
          `../src/i18n/locales/${language}/factory.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ) as {
      flow: {
        nodes: Record<string, { label: string; about: string }>;
        edges: Record<string, string>;
      };
    }
  ).flow;

// Every box and answer of a flow has its words in a language.
function assertWords(language: string, flow: ReturnType<typeof flowOf>) {
  const said = words(language);
  for (const node of flow.nodes) {
    assert.ok(said.nodes[node.id]?.label, `${language} ${node.id}`);
    assert.ok(said.nodes[node.id]?.about, `${language} ${node.id}`);
  }
  for (const edge of flow.edges)
    if (edge.label) assert.ok(said.edges[edge.label], edge.label);
}

test("both flows join up, and every box and answer has its words in every language", () => {
  for (const variant of ["build", "review"] as const) {
    const { nodes, edges } = flowOf(variant);
    const ids = new Set(nodes.map((node) => node.id));
    assert.equal(ids.size, nodes.length);
    for (const edge of edges) {
      assert.ok(ids.has(edge.from), edge.from);
      assert.ok(ids.has(edge.to), edge.to);
    }
    // Every decision has at least two answers.
    for (const node of nodes.filter((one) => one.shape === "decision"))
      assert.ok(edges.filter((edge) => edge.from === node.id).length >= 2);
    for (const language of ["en", "it", "de"])
      assertWords(language, { nodes, edges });
  }
});

test("where the builder is: the step it is at now, which time, and the steps before", () => {
  const where = whereOf([
    { step: "start", round: null, of: null },
    { step: "build", round: 1, of: 3 },
    { step: "main", round: null, of: null },
    { step: "checks", round: null, of: null },
    { step: "fix", round: 1, of: 3 },
    { step: "checks", round: 1, of: 3 },
  ]);
  assert.equal(where.variant, "build");
  assert.equal(where.now, "checks");
  assert.equal(where.round, 1);
  assert.deepEqual([...where.passed], ["start", "build", "main", "fix"]);
  assert.equal(nowIn(flowOf("build"), where.now), "checks");

  // Answering review comments is the other flow.
  const answering = whereOf([{ step: "comments", round: null, of: null }]);
  assert.equal(answering.variant, "review");
  assert.equal(nowIn(flowOf("review"), answering.now), "comments");

  // Not on the card: nothing stands out; a card in Review shows that flow.
  assert.equal(nowIn(flowOf("build"), whereOf([]).now), null);
  assert.equal(whereOf([], true).variant, "review");
});
