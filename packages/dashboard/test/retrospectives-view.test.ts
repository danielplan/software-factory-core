import assert from "node:assert/strict";
import { test } from "node:test";

import type { Finding, RetrospectivesView } from "../src/api/client.ts";
import { ENGLISH } from "../src/i18n/messages.ts";
import { placeOf } from "../src/lib/routes.ts";
import {
  groupsOf,
  statusOf,
  waysOf,
} from "../src/extensions/retrospectives/view.ts";

// The Retrospectives page: its address, its findings in three groups, where
// one to look at can go, and the line saying when it last looked.

const finding = (id: string, over: Partial<Finding> = {}): Finding => ({
  id,
  key: id.toLowerCase(),
  card: 7,
  title: `Finding ${id}`,
  what: "What happened.",
  evidence: "",
  where: "factory",
  why: "",
  at: "2026-12-03T10:00:00.000Z",
  last: "2026-12-03T10:00:00.000Z",
  times: 1,
  status: "new",
  sent: null,
  ...over,
});

const view = (over: Partial<RetrospectivesView> = {}): RetrospectivesView => ({
  looking: false,
  lastLook: null,
  problem: null,
  sendToKobble: false,
  waiting: 0,
  signals: true,
  findings: [],
  ...over,
});

test("the page has its own address and its name in the sidebar", () => {
  assert.deepEqual(placeOf("#retrospectives"), {
    page: "retrospectives",
    open: null,
  });
  assert.equal(ENGLISH("shell.pages.retrospectives"), "Retrospectives");
  assert.equal(
    ENGLISH("retrospectives.status.looked", { at: "10:00", count: 2 }),
    "Last looked back 10:00. 2 built cards are waiting.",
  );
});

test("the findings are in three groups: to look at, sent and dismissed", () => {
  const groups = groupsOf(
    view({
      findings: [
        finding("R-0001"),
        finding("R-0002", { status: "sent" }),
        finding("R-0003", { status: "dismissed" }),
        finding("R-0004"),
      ],
    }),
  );
  assert.deepEqual(
    [groups.open, groups.sent, groups.dismissed].map((group) =>
      group.map((one) => one.id),
    ),
    [["R-0001", "R-0004"], ["R-0002"], ["R-0003"]],
  );
});

test("a finding goes where the kobold put it, either way when it was not sure, and never to the app without Signals", () => {
  assert.deepEqual(waysOf(finding("a"), true), ["factory"]);
  assert.deepEqual(waysOf(finding("b", { where: "app" }), true), ["app"]);
  assert.deepEqual(waysOf(finding("c", { where: "unsure" }), true), [
    "factory",
    "app",
  ]);
  assert.deepEqual(waysOf(finding("d", { where: "unsure" }), false), [
    "factory",
  ]);
  assert.deepEqual(waysOf(finding("e", { where: "app" }), false), []);
});

test("the line says it is looking, it never looked, or when it last did with the cards waiting", () => {
  assert.deepEqual(statusOf(view({ looking: true })), { kind: "looking" });
  assert.deepEqual(statusOf(view()), { kind: "never" });
  assert.deepEqual(
    statusOf(view({ lastLook: "2026-12-03T10:00:00.000Z", waiting: 2 })),
    { kind: "looked", at: "2026-12-03T10:00:00.000Z", waiting: 2 },
  );
});
