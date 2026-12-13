import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { talkFrom, talkText } from "../../core/src/kobble/conversation.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Pictures the team puts in the chat (pasted, dropped or chosen): kept in
// the exploration's pictures/ folder with the message that carries them,
// sent with or without words; Doodle is told where they are to look at
// them; what is not a picture, or too many, is refused.

// A one-pixel PNG.
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("a picture goes with the person's message, and Doodle is told where it is to look at it", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "I see: the two name boxes." },
    { calls: [], reply: "Only the picture, got it." },
  ]);
  try {
    const sent = await factory.press("/say", {
      id: "X-3",
      text: "This part is confusing",
      pictures: [PIXEL],
    });
    assert.equal(sent.status, 200);
    const page = await factory.settled("X-3");
    const mine = page.talk.messages.findLast((one) => one.from === "you");
    assert.ok(mine);
    assert.equal(mine.text, "This part is confusing");
    assert.equal(mine.pictures?.length, 1);
    const [name = ""] = mine.pictures ?? [];
    assert.match(name, /^[\w-]+\.png$/);
    const file = join(
      factory.root,
      "kobble",
      "explorations",
      "X-3",
      "pictures",
      name,
    );
    assert.ok(existsSync(file));
    const prompt = factory.seen[0]?.prompt ?? "";
    assert.match(prompt, /^This part is confusing/);
    assert.ok(prompt.includes(file));
    assert.match(prompt, /Read each file to see it/);
    assert.match(
      prompt,
      /your build works in its own copy and does not see it/,
    );
    // Kept in conversation.md with the message.
    const kept = readFileSync(
      join(factory.root, "kobble", "explorations", "X-3", "conversation.md"),
      "utf8",
    );
    assert.ok(
      kept.includes(
        `**You:** <!-- pictures: ${JSON.stringify([name])} -->\nThis part is confusing`,
      ),
    );
    // A picture alone, no words.
    await factory.press("/say", { id: "X-3", text: "", pictures: [PIXEL] });
    const alone = (await factory.settled("X-3")).talk.messages.findLast(
      (one) => one.from === "you",
    );
    assert.ok(alone);
    assert.equal(alone.text, "");
    assert.equal(alone.pictures?.length, 1);
    // The page serves it.
    const served = await fetch(
      `${factory.base}/api/kobble/explorations/picture?id=X-3&name=${name}`,
    );
    assert.equal(served.status, 200);
    assert.equal(served.headers.get("content-type"), "image/png");
  } finally {
    await factory.close();
  }
});

test("only pictures, at most six, and words or a picture to send", async () => {
  const factory = await explorationsFactory();
  try {
    const say = (more: object) =>
      factory.press("/say", { id: "X-3", text: "Look", ...more });
    assert.equal(
      (await say({ pictures: ["data:text/plain;base64,aGk="] })).status,
      409,
    );
    assert.match(
      String((await say({ pictures: Array(7).fill(PIXEL) })).body["error"]),
      /At most 6 pictures/,
    );
    assert.equal((await say({ pictures: "not a list" })).status, 409);
    assert.equal(
      (await factory.press("/say", { id: "X-3", text: "  " })).status,
      409,
    );
  } finally {
    await factory.close();
  }
});

test("conversation.md keeps a message's pictures, and drops names that are not files of its own", () => {
  const talk = {
    session: null,
    messages: [
      { from: "you" as const, text: "This", pictures: ["a1b2c3d4.png"] },
      { from: "kobold" as const, text: "I see." },
    ],
  };
  assert.deepEqual(talkFrom(talkText(talk)), talk);
  const odd = talkFrom('**You:** <!-- pictures: ["../secret.png"] -->\nThis\n');
  assert.deepEqual(odd.messages, [{ from: "you", text: "This" }]);
});
