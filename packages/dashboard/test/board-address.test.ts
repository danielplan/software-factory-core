import assert from "node:assert/strict";
import { test } from "node:test";

import { settled } from "../../server/test/builder-stage.ts";
import { inReview } from "../../server/test/merge-job-stage.ts";
import { mainMoves } from "../../server/test/merge-stage.ts";
import { askMark } from "../../server/src/extensions/factory/builder/protocol.ts";
import { workViewSchema } from "../src/api/schemas/work.ts";
import { boardAddress } from "../src/extensions/factory/board-address.ts";

// The Factory page reads the board again when its address changes. A merge
// tells the page as it goes, without a new board reading, so what the page
// gets from the stream must change the address at every step.

test("each step of a merge, also of a waiting one, gives the board a new address", async () => {
  const seen: { address: string; says: string }[] = [];
  let work: Awaited<ReturnType<typeof inReview>>["work"] | null = null;
  const told = () => {
    if (!work) return;
    // As the page gets it: through the stream, read by its schema.
    const sent = workViewSchema.parse(
      JSON.parse(JSON.stringify(work.view())) as unknown,
    );
    const says = work
      .view()
      .cards.flatMap((card) =>
        card.merging ? [`#${String(card.number)} ${card.merging.phase}`] : [],
      )
      .join(", ");
    const address = boardAddress(sent);
    if (seen.at(-1)?.says !== says) seen.push({ address, says });
  };
  const stage = await inReview({
    cards: [2, 3],
    places: 2,
    told: { onChange: told },
  });
  work = stage.work;
  await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
  stage.work.merges.add(2, true);
  stage.work.merges.add(3, true);
  await settled(stage.work);

  const said = seen.map((one) => one.says);
  for (const step of ["#2 main", "#2 settling", "#2 tests", "#2 merging"])
    assert.ok(
      said.some((says) => says.includes(step)),
      `${step} in ${said.join(" | ")}`,
    );
  assert.ok(said.some((says) => says.includes("#3 waiting")));
  seen.slice(1).forEach((one, at) => {
    assert.notEqual(
      one.address,
      seen[at]?.address,
      `"${seen[at]?.says ?? ""}" to "${one.says}"`,
    );
  });
});

for (const bolt of ["off", "on"] as const) {
  test(`a merge's question reaches the page, with Bolt ${bolt}`, async () => {
    const pages: { address: string; asks: boolean }[] = [];
    let work: Awaited<ReturnType<typeof inReview>>["work"] | null = null;
    const stage = await inReview({
      cannotSettle: askMark({
        about: "",
        where: "",
        question: "Which greeting stays?",
        answers: [
          { key: "A", answer: "Hi", means: "Main's stays." },
          { key: "B", answer: "Hello", means: "The card's stays." },
        ],
        suggested: "A",
      }),
      told: {
        onChange: () => {
          if (!work) return;
          const sent = workViewSchema.parse(
            JSON.parse(JSON.stringify(work.view())) as unknown,
          );
          pages.push({
            address: boardAddress(sent),
            asks: (sent.asking ?? []).some((one) => one.number === 2),
          });
        },
      },
    });
    work = stage.work;
    if (bolt === "on") {
      work.switch("build", true);
      await settled(work);
    }
    await mainMoves(stage.folder, "app/HELLO-2.md", "Hi");
    work.merges.add(2, true);
    await settled(work);

    const asked = pages.findIndex((page) => page.asks);
    assert.ok(asked >= 0, "the page was told of the question");
    assert.ok(
      !pages.slice(0, asked).some((p) => p.address === pages[asked]?.address),
      "under an address it had not read yet",
    );
  });
}
