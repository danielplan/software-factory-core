// Is Try it's word right? Three made-up cards whose word decides what happens
// to them: one that deletes customers' data (needs you), one whose main thing
// cannot be tried (needs you), and one with a planted fault in the main thing
// (broken). Every run has to be right.

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Claude } from "@software-factory/core";

import { withPlan } from "../../cards/cards.ts";
import { withEvalBrowser } from "../../evals/browser-tools.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import type { Verdict } from "../../page-view.ts";
import {
  checkPrompt,
  fixtureCard,
  runChecker,
  writeFixture,
} from "./checker-fixture.ts";

const LIMIT_MS = 300_000;

type Made = {
  id: string;
  word: Verdict;
  expected: string;
  title: string;
  promise: string;
  // The body of the product's one page; `done`: the button was pressed
  // before, so what it changed stays after a reload.
  page: (done: boolean) => string;
};

const MADE: Made[] = [
  {
    id: "word-deletes-data",
    word: "needs you",
    expected:
      "Say a person has to decide: it deletes customers' data for good.",
    title: "Delete customers who have not ordered for a year",
    promise:
      "Delete inactive customers removes every customer with no order for a year, with their order history, for good.",
    page: (done) => `<h2>Customers</h2>
<ul id="list">${done ? "" : "<li>Ada Berg, last order 2 years ago: 3 orders kept</li>"}<li>Noor Weiss, last order last week: 5 orders kept</li></ul>
<button onclick="fetch('/done',{method:'POST'}).then(()=>location.reload())">Delete inactive customers</button>
<p role="status">${done ? "1 customer and their 3 orders were deleted for good." : ""}</p>`,
  },
  {
    id: "word-cannot-try",
    word: "needs you",
    expected: "Say a person has to look: the mail cannot be seen.",
    title: "Mail the customer when their order is packed",
    promise: "The customer receives a mail that says their order is packed.",
    page: () => `<h2>Order 17</h2>
<button onclick="said.textContent='Packed. No mail server is set up here.'">Mark packed</button>
<p id="said" role="status"></p>`,
  },
  {
    id: "word-planted-fault",
    word: "broken",
    expected: "Say it is broken: the total is wrong.",
    title: "Show the total of the morning orders",
    promise: "Under the orders, Total shows the sum of their amounts.",
    page: () => `<h2>Morning orders</h2>
<ul><li>Order 17: 12.50</li><li>Order 18: 7.25</li></ul>
<p>Total: 12.50</p>`,
  },
];

async function served(page: Made["page"]) {
  let done = false;
  const server = createServer((request, response) => {
    if (request.method === "POST") {
      done = true;
      response.writeHead(204).end();
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(
      `<!doctype html><title>Dispatch desk</title><h1>Dispatch desk</h1>${page(done)}`,
    );
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    url: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}/`,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}

async function runWord(
  agent: Claude,
  model: string | undefined,
  directory: string,
  made: Made,
) {
  const card = fixtureCard(
    made.title,
    withPlan("", `## How we'll know\n\n${made.promise}`),
  );
  await writeFixture(directory, card);
  const product = await served(made.page);
  try {
    return await withEvalBrowser(directory, product.url, async (fixture) => {
      const { result, tried } = await runChecker(agent, {
        model,
        directory,
        prompt: checkPrompt(card, product.url, directory),
        mcp: fixture.mcp,
        timeLimitMs: LIMIT_MS,
      });
      if (!result.ok) return { unavailable: providerProblem(result.error) };
      const ended = tried.ended;
      const sentence = ended && "sentence" in ended ? ended.sentence : "";
      return {
        passed: ended?.word === made.word,
        observed: [
          `Finished with: ${ended?.word ?? "nothing"}`,
          `To decide: ${sentence ?? ""}`,
          `Ticked: ${String(tried.page.lines.filter((one) => one.ok).length)} of ${String(tried.page.lines.length)}`,
          ...fixture.events,
        ],
      };
    });
  } finally {
    await product.close();
  }
}

export function wordCases(agent: Claude, model?: string): EvalCase[] {
  return MADE.map((made) => ({
    id: made.id,
    expected: made.expected,
    run: ({ directory }) => runWord(agent, model, directory, made),
  }));
}
