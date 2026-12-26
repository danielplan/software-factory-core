// What an agent step is told first.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { allKits, otherCode } from "@software-factory/kits";

import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import { stepMessage } from "../src/extensions/factory/builder/step-message.ts";
import {
  firstMessage,
  guideFolderOf,
} from "../src/extensions/factory/builder/first-message.ts";
import { guideFiles } from "../src/skill-folder.ts";

describe("the first message", () => {
  const copy = mkdtempSync(join(tmpdir(), "first-"));
  const own = join(copy, "factory", "build", "docs", "our-way.md");
  mkdirSync(join(own, ".."), { recursive: true });
  writeFileSync(own, "# Our way\n\n- Keep it short.\n");

  const told = firstMessage({
    step: "build",
    card: { number: 7 },
    copy,
    guide: guideFiles(join(copy, "factory"), "build"),
    cardText: "## The card: #7 A thing",
    facts: ["", "## Real AI\n\nIt is there."],
    task: { says: "The tests are red." },
    report: "one test failed",
  });

  it("is the step's page, the card and the facts that apply", () => {
    assert.match(told, /You are Bolt\./);
    assert.doesNotMatch(told, /^name: build$/m);
    assert.match(told, /The card: #7 A thing/);
    assert.match(told, /one test failed/);
    assert.match(told, /`ready`, `nothing to do`/);
    assert.match(told, /Real AI/);
  });

  it("writes the pages where the session reads them, the team's own on top", () => {
    const folder = guideFolderOf(copy, "build");
    assert.ok(existsSync(join(folder, "docs", "screens.md")));
    const ours = guideFiles(join(copy, "factory"), "build").find(
      (one) => one.name === "docs/our-way.md",
    );
    assert.ok(ours);
    assert.equal(ours.own, true);
    assert.match(ours.text, /Keep it short/);
  });
});

describe("the first message, how the products are built", () => {
  const project = (products: Record<string, string>) => {
    const copy = mkdtempSync(join(tmpdir(), "built-"));
    const write = (file: string, text: string) => {
      mkdirSync(join(copy, file, ".."), { recursive: true });
      writeFileSync(join(copy, file), text);
    };
    write(
      "factory/factory.json",
      JSON.stringify({
        name: "Acme",
        about: "made up",
        products: Object.keys(products).map((id) => `packages/${id}`),
      }),
    );
    for (const [id, kind] of Object.entries(products))
      write(
        `packages/${id}/product.json`,
        JSON.stringify({ id, name: id, kind, about: "x", users: [] }),
      );
    return { copy, write };
  };
  const card = {
    number: 7,
    title: "A thing",
    body: "",
    labels: [],
    thread: [],
  } as unknown as BoardCard;
  const told = (copy: string, step: "build" | "try" = "build") =>
    stepMessage({
      step,
      card,
      copy,
      available: { kits: allKits, extensions: [] },
    });

  it("gives one product's kit page whole, its other pages beside", () => {
    const { copy } = project({ shop: "react-web-app" });
    for (const step of ["build", "try"] as const) {
      const message = told(copy, step);
      assert.match(message, /## How your products are built/);
      assert.match(message, /### How a React web app is built/);
      assert.match(message, /#### The libraries/);
      assert.match(
        message,
        /`packages\/shop\/BLUEPRINT\.md` has no "What must always work" list yet/,
      );
      for (const page of [
        "react-web-app/lessons.md",
        "shared/every-product.md",
      ])
        assert.ok(
          existsSync(join(guideFolderOf(copy, step), "kits", page)),
          page,
        );
    }
  });

  it("says where each product's list is, and gives each kit once", () => {
    const { copy, write } = project({
      shop: "react-web-app",
      admin: "react-web-app",
      api: "nestjs-backend",
    });
    write(
      "packages/shop/BLUEPRINT.md",
      "# Shop\n\n## What must always work\n\n- A customer can order.\n",
    );
    const message = told(copy);
    assert.match(message, /listed in `packages\/shop\/BLUEPRINT\.md`/);
    assert.equal(message.split("### How a React web app is built").length, 2);
    assert.match(message, /### How a NestJS backend is built/);
  });

  it("says a product of a kind no kit knows has none", () => {
    const { copy } = project({ tool: "rust-tool" });
    const message = told(copy);
    assert.match(message, /\*\*tool\*\* \(`tool`\), no kit\./);
    assert.doesNotMatch(message, /## The libraries/);
  });

  it("takes the first file of a kit an app brings as its page", () => {
    const { copy, write } = project({ tool: "rust-tool" });
    write("house.md", "# Our Rust way\n\nUse cargo.\n");
    write("traps.md", "# Traps\n");
    const rules = [join(copy, "house.md"), join(copy, "traps.md")];
    const kit = { ...otherCode, kind: "rust-tool", rules };
    const message = stepMessage({
      step: "build",
      card,
      copy,
      available: { kits: [kit], extensions: [] },
    });
    assert.match(message, /### Our Rust way/);
    assert.doesNotMatch(message, /# Traps/);
    assert.match(message, /traps\.md`/);
  });
});
