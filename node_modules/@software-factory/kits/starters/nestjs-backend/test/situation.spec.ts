import assert from "node:assert/strict";
import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { SentController } from "../src/outside/sent.controller.js";
import { MadeUpEmail } from "../src/outside/email.js";
import { SituationController } from "../src/database/situation.controller.js";
import { replaceWith, type Situation } from "../src/database/situations.js";

const settings = (values: Record<string, string>) =>
  ({ get: (key: string) => values[key] }) as never;
const real = settings({});
const copy = settings({ FACTORY_OUTSIDE: "made-up", FACTORY_COPY: "/a/copy" });

function database() {
  const done: string[] = [];
  const tx = {
    execute: async () => done.push("sql"),
    insert: () => ({ values: async () => done.push("insert") }),
  };
  return {
    done,
    db: {
      transaction: async (work: (on: typeof tx) => Promise<void>) => work(tx),
    } as never,
  };
}

test("the real product has no situations and no page of sent mail", async () => {
  const { done, db } = database();
  await assert.rejects(new SituationController(real, db).load("normal-day"), {
    code: "not_found",
  });
  assert.throws(() => new SentController(real, new MadeUpEmail()).page(), {
    code: "not_found",
  });
  assert.deepEqual(done, []);
});

test("a copy loads a situation by its key or its name", async () => {
  const { db } = database();
  const situations = new SituationController(copy, db);
  for (const asked of ["normal-day", "A normal day"])
    assert.equal((await situations.load(asked)).situation, "normal-day");
});

test("an unknown name lists the situations there are", async () => {
  const { db } = database();
  await assert.rejects(new SituationController(copy, db).load("sold-out"), {
    code: "unknown_situation",
    message: /normal-day/,
  });
});

const things = pgTable("things", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
});

test("a situation replaces the rows and keeps numbering after them", async () => {
  const { done, db } = database();
  const situation = {
    tables: { things: [{ id: 3, name: "Spade" }] },
  } as unknown as Situation;
  await replaceWith(db, situation, [things]);
  assert.deepEqual(done, ["sql", "insert", "sql"]);
});

test("a database without tables has nothing to replace", async () => {
  const { done, db } = database();
  await replaceWith(db, { tables: {} } as unknown as Situation, []);
  assert.deepEqual(done, []);
});

test("neither setting alone makes a copy", () => {
  const half = settings({ FACTORY_OUTSIDE: "made-up" });
  assert.throws(() => new SentController(half, new MadeUpEmail()).page(), {
    code: "not_found",
  });
});
