import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkHtml,
  saysOf,
} from "../src/extensions/explorations/drawing-html.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A spot in a sketch that says something when it is clicked (data-say): the
// words go to Doodle as the team's message, like a tapped answer.

const SKETCH = `<div><b data-say="We go with B">B · Many projects, a switcher</b><i data-say='We go with "C"'>C · Both</i><p>Today</p></div>`;

test("a drawing may carry data-say, and still refuses what runs or reaches out", () => {
  assert.equal(checkHtml(SKETCH), SKETCH);
  for (const bad of [
    '<b data-say="We go with B" onclick="x()">B</b>',
    '<b data-say="We go with B"><script>x()</script></b>',
    '<form data-say="We go with B"><button>B</button></form>',
    '<a data-say="B" href="https://a.example/">B</a>',
  ])
    assert.throws(() => checkHtml(bad), bad);
});

test("the words of a drawing's data-say spots are read in its order, with their quotes", () => {
  assert.deepEqual(saysOf(SKETCH), ["We go with B", 'We go with "C"']);
  assert.deepEqual(saysOf("<b data-say=' '>x</b><p>none</p>"), []);
  assert.deepEqual(
    saysOf('<b data-say="Tom &amp; Jerry &quot;win&quot;">x</b>'),
    ['Tom & Jerry "win"'],
  );
  // Read as the browser reads them, so the page's words match.
  assert.deepEqual(
    saysOf('<b data-say="We&apos;re in, it&#8217;s B &#x1F44D;">x</b>'),
    ["We're in, it’s B 👍"],
  );
});

test("a click on a data-say spot is said to Doodle as the team's own words; words the drawing does not carry are refused", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["draw", { kind: "html", title: "Two ways", html: SKETCH }]],
      reply: "I sketched the ways.",
    },
    { calls: [], reply: "B it is." },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const say = (words: string) =>
      factory.press("/board", {
        id: "X-3",
        do: { act: "say", id: "drawing-1", words },
      });
    assert.notEqual((await say("We go with Z")).status, 200);
    assert.equal((await say("We go with B")).status, 200);
    await factory.settled("X-3");
    assert.ok(factory.seen.at(-1)?.prompt.startsWith("We go with B\n"));
  } finally {
    await factory.close();
  }
});
