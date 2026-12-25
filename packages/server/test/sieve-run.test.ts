// Sieve's files and its one run, and the history it reads.

import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Claude, KobbleStore } from "@software-factory/core";
import { describe, it } from "node:test";

import {
  instructionsOf,
  sieveFiles,
} from "../src/extensions/signals/sieve-folder.ts";
import { read, search } from "../src/extensions/signals/sieve-read.ts";
import { runSieve } from "../src/extensions/signals/sieve-run.ts";
import { remember } from "../src/extensions/signals/sieve-take.ts";

import { historyOf } from "../src/extensions/signals/sieve-history.ts";
import { git } from "./git-project.ts";
import { setup } from "./sieve-fixture.ts";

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
    await runSieve(claude, deps, "s-1");
    assert.ok(said.at(-1)?.includes("Stop was pressed"));
    assert.equal(store.sorting().groups.length, 1);
    assert.equal(statusOf(store, "S-0003"), "new");
  });

  it("says why when the agent could not run", async () => {
    const { deps } = setup();
    const claude = {
      run: () => Promise.resolve({ ok: false, error: "no access" }),
    } as unknown as Claude;
    await assert.rejects(
      runSieve(claude, deps, "s-1"),
      new RegExp("no access"),
    );
  });
});
