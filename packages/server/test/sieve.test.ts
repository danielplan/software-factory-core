// Sieve's folder, its tools and its one run: the promises hold whatever the
// agent tries, and what it places is saved at once.

import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Claude, KobbleStore } from "@software-factory/core";
import { describe, it } from "node:test";

import type { SieveDeps } from "../src/extensions/signals/sieve-deps.ts";
import {
  instructionsOf,
  sieveFiles,
} from "../src/extensions/signals/sieve-folder.ts";
import {
  listSignals,
  listTickets,
  read,
  search,
} from "../src/extensions/signals/sieve-read.ts";
import { runSieve } from "../src/extensions/signals/sieve-run.ts";
import {
  putAway,
  remember,
  takeOut,
  writeTicket,
} from "../src/extensions/signals/sieve-write.ts";
import { historyOf } from "../src/extensions/signals/sieve-history.ts";
import { git } from "./git-project.ts";
import { acme } from "./sort-fixture.ts";

function setup(over: Partial<SieveDeps> = {}) {
  const { store, factory } = acme();
  const deps: SieveDeps = {
    store,
    project: factory,
    factory,
    cards: () => [
      { number: 41, title: "The basket", stage: "done", closed: false },
    ],
    explorations: () => [
      { id: "X-1", title: "A basket that stays", status: "exploring" },
    ],
    report: (signals) =>
      signals.map((one) =>
        store.put("signals", {
          ...one,
          id: store.nextId("signals"),
          already: null,
        }),
      ),
    history: () => Promise.resolve(""),
    board: true,
    saved: () => {},
    doing: () => {},
    stopped: () => false,
    ...over,
  };
  return { deps, store, factory };
}

const TICKET = {
  title: "The basket is empty later",
  text: "What is put in the basket should still be there on return.",
  group: "Basket",
  type: "bug" as const,
  way: "easy" as const,
  signals: ["S-0002"],
};

const statusOf = (store: KobbleStore, id: string) =>
  store.get("signals", id)?.status;

describe("Sieve's folder", () => {
  it("lets a project replace a file and add one", () => {
    const { factory } = setup();
    const write = (name: string, text: string) => {
      const file = join(factory, "sieve", name);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
    };
    write("docs/tickets.md", "Ours.");
    write("docs/more.md", "Also ours.");
    const files = sieveFiles(factory);
    assert.deepEqual(
      files.map((one) => one.name),
      [
        "SKILL.md",
        "docs/already-known.md",
        "docs/interviews.md",
        "docs/more.md",
        "docs/our-way.md",
        "docs/tickets.md",
        "tools.md",
      ],
    );
    assert.deepEqual(
      files.find((one) => one.name === "docs/tickets.md"),
      {
        name: "docs/tickets.md",
        own: true,
        text: "Ours.",
      },
    );
    assert.ok(instructionsOf(files).includes("You are Sieve."));
  });

  it("remembers in the project's own page, made from Kobble's", () => {
    const { deps, factory } = setup();
    remember(deps, "Three sentences\nare enough.");
    remember(deps, "Write in Italian.");
    const page = readFileSync(join(factory, "sieve/docs/our-way.md"), "utf8");
    assert.ok(page.includes("# Our way"));
    assert.ok(page.includes("- Three sentences are enough.\n"));
    assert.ok(page.includes("- Write in Italian.\n"));
    assert.throws(
      () => remember(deps, "  "),
      new RegExp("nothing to remember"),
    );
  });
});

describe("write ticket", () => {
  it("saves the ticket and marks its signals at once", () => {
    const { deps, store } = setup();
    writeTicket(deps, TICKET);
    const [group] = store.sorting().groups;
    assert.partialDeepStrictEqual(group, {
      id: "G-1",
      signals: ["S-0002"],
      kind: "handoff",
      way: "easy",
      ticket: { number: null },
    });
    assert.ok(store.sorting().sorted.includes("S-0002"));
  });

  it("keeps one signal on one ticket and the version before", () => {
    const { deps, store } = setup({ board: false });
    writeTicket(deps, { ...TICKET, signals: ["S-0002", "S-0003"] });
    writeTicket(deps, {
      ...TICKET,
      title: "Delivery times are unclear",
      signals: ["S-0003"],
    });
    writeTicket(deps, { ticket: "G-1", text: "A shorter text." });
    const [first, second] = store.sorting().groups;
    assert.deepEqual(first?.signals, ["S-0002"]);
    assert.equal(first.before?.detail, TICKET.text);
    assert.deepEqual(second?.signals, ["S-0003"]);
  });

  it("only adds signals to a ticket a person worked on", () => {
    const { deps, store } = setup();
    writeTicket(deps, TICKET);
    const sorting = store.sorting();
    store.saveSorting({
      ...sorting,
      groups: sorting.groups.map((one) => ({ ...one, moved: true })),
    });
    assert.throws(
      () => writeTicket(deps, { ticket: "G-1", title: "Other" }),
      new RegExp("only the signals to add"),
    );
    assert.throws(
      () => putAway(deps, ["S-0002"], "no"),
      new RegExp("its signals stay"),
    );
    writeTicket(deps, { ticket: "G-1", signals: ["S-0003"] });
    assert.partialDeepStrictEqual(store.sorting().groups[0], {
      title: TICKET.title,
      signals: ["S-0002", "S-0003"],
      fresh: ["S-0003"],
    });
  });

  it("refuses somebody's words, and a clear one nothing agreed", () => {
    const { deps, store } = setup();
    const signal = store.get("signals", "S-0002");
    if (!signal) throw new Error("no signal");
    store.put("signals", {
      ...signal,
      source: "app",
      text: "my basket was completely empty when I came back on Tuesday evening",
    });
    assert.throws(
      () =>
        writeTicket(deps, {
          ...TICKET,
          text: "Somebody: my basket was completely empty when I came back on Tuesday evening.",
        }),
      new RegExp("repeats what somebody said"),
    );
    const clear = { ...TICKET, way: "clear" as const };
    assert.throws(() => writeTicket(deps, clear), new RegExp("is neither"));
    assert.throws(
      () => writeTicket(deps, { ...clear, agreed: "../outside.md" }),
      new RegExp("is neither"),
    );
    assert.throws(
      () => writeTicket(deps, { ...clear, type: "wish", agreed: "#41" }),
      new RegExp("Only something broken"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, way: "open" }),
      new RegExp("question to decide"),
    );
    assert.deepEqual(store.sorting().groups, []);
    writeTicket(deps, { ...clear, agreed: "#41" });
    assert.equal(store.sorting().groups[0]?.agreed, "#41");
  });

  it("refuses what is not whole, unknown or dealt with", () => {
    const { deps } = setup();
    assert.throws(
      () => writeTicket(deps, { title: "x" }),
      new RegExp("needs a title"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, signals: [] }),
      new RegExp("at least one signal"),
    );
    assert.throws(
      () => writeTicket(deps, { ...TICKET, signals: ["S-9999"] }),
      new RegExp("no signal"),
    );
    assert.throws(
      () => writeTicket(deps, { ticket: "G-9" }),
      new RegExp("no ticket"),
    );
    putAway(deps, ["S-0002"], "Said before.");
    assert.throws(
      () => writeTicket(deps, TICKET),
      new RegExp("already dealt with"),
    );
  });
});

describe("put away and take out", () => {
  it("puts away only with a reason, and keeps the signal", () => {
    const { deps, store } = setup();
    assert.throws(() => putAway(deps, ["S-0002"], " "), new RegExp("reason"));
    assert.equal(statusOf(store, "S-0002"), "new");
    putAway(deps, ["S-0002"], "Fixed in 1.2.");
    assert.partialDeepStrictEqual(store.get("signals", "S-0002"), {
      status: "dismissed",
      putAway: "Fixed in 1.2.",
    });
  });

  it("takes out only words that are in the text, once", () => {
    const { deps, store } = setup();
    store.put("interviews", {
      id: "I-0001",
      title: "A call",
      at: "2026-01-02T10:00:00.000Z",
      medium: "text",
      file: null,
      state: "read",
      text: "Well.\nI cannot find   where the prices are kept. That is it.",
      problem: null,
      signals: [],
    });
    const said = {
      interview: "I-0001",
      quote: "I cannot find where the prices are kept.",
      meant: "Prices are hard to find.",
      type: "wish" as const,
    };
    assert.ok(listSignals(deps, false).includes("I-0001: A call"));
    assert.throws(
      () => takeOut(deps, { ...said, quote: "I never find the prices." }),
      new RegExp("not in the text"),
    );
    assert.ok(takeOut(deps, said).includes("Taken out"));
    assert.ok(takeOut(deps, said).includes("taken out before"));
    assert.equal(store.get("interviews", "I-0001")?.signals.length, 1);
    assert.ok(read(deps, "I-0001").includes("where the prices"));
    assert.throws(
      () => takeOut(deps, { ...said, interview: "I-0009" }),
      new RegExp("no text"),
    );
  });
});

describe("what Sieve can look at", () => {
  it("lists, reads and searches", async () => {
    const { deps } = setup({ history: () => Promise.resolve("abc fixed") });
    writeTicket(deps, { ...TICKET, question: "Keep it how long?" });
    assert.ok(!listSignals(deps, false).includes("S-0002"));
    assert.ok(listSignals(deps, true).includes("S-0002"));
    assert.ok(listTickets(deps).includes("G-1 [Basket; easy]"));
    assert.ok(read(deps, "G-1").includes("Keep it how long?"));
    assert.ok(read(deps, "S-0002").includes("S-0002"));
    assert.throws(() => read(deps, "I-0009"), new RegExp("nothing called"));
    const found = await search(deps, "basket");
    assert.ok(found.includes("#41 (done)"));
    assert.ok(found.includes("X-1 (exploring)"));
    assert.ok(found.includes("abc fixed"));
    await assert.rejects(search(deps, "a"), new RegExp("Give a word"));
  });
});

describe("the product's history", () => {
  it("says which release holds a change, and nothing without one", async () => {
    const { factory } = setup();
    assert.equal(await historyOf(factory, "basket"), "");
    git(factory, "init", "-q");
    git(factory, "config", "user.email", "test@example.com");
    git(factory, "config", "user.name", "Pia");
    git(factory, "commit", "-q", "--allow-empty", "-m", "Keep the basket");
    git(factory, "tag", "v1.0.0");
    git(
      factory,
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "Basket on two devices",
    );
    const found = await historyOf(factory, "basket");
    assert.match(found, /Keep the basket \(released in v1.0.0\)/);
    assert.match(found, /two devices \(not released yet\)/);
    assert.equal(await historyOf(factory, "a"), "");
  });
});

describe("Sieve's run", () => {
  it("gives the agent its files and tools, and Stop ends them", async () => {
    let stopped = false;
    const { deps, store } = setup({ stopped: () => stopped });
    const said: string[] = [];
    const claude = {
      run: async (options: Parameters<Claude["run"]>[0]) => {
        const { mcp, instructions } = options;
        if (!mcp) throw new Error("no tools");
        assert.ok(instructions?.includes("# Sieve's tools"));
        const client = new Client({ name: "agent", version: "1.0.0" });
        await client.connect(
          new StreamableHTTPClientTransport(new URL(mcp.url), {
            requestInit: { headers: mcp.headers },
          }),
        );
        const call = async (
          name: string,
          input: Record<string, unknown> = {},
        ) => {
          const result = await client.callTool({ name, arguments: input });
          said.push(JSON.stringify(result.content));
        };
        await call("list_signals");
        await call("list_tickets");
        await call("write_ticket", TICKET);
        await call("read", { id: "G-1" });
        await call("search", { words: "basket" });
        await call("remember", { line: "Short texts." });
        await call("take_out_a_signal", {
          interview: "I-0009",
          quote: "x",
          meant: "x",
          type: "bug",
        });
        stopped = true;
        await call("put_away", { signals: ["S-0003"], reason: "no" });
        await client.close();
        return { ok: true, text: "" };
      },
    } as unknown as Claude;
    await runSieve(claude, deps);
    assert.ok(said.at(-1)?.includes("Stop was pressed"));
    assert.equal(store.sorting().groups.length, 1);
    assert.equal(statusOf(store, "S-0003"), "new");
  });

  it("says why when the agent could not run", async () => {
    const { deps } = setup();
    const claude = {
      run: () => Promise.resolve({ ok: false, error: "no access" }),
    } as unknown as Claude;
    await assert.rejects(runSieve(claude, deps), new RegExp("no access"));
  });
});
