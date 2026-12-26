// What is done for a prototype before Doodle builds in its copy: the screen
// it is seen on, kept at once from the product the words around it name (so
// the board shows it on a phone's screen while it is built), and what Doodle
// is told once the copy is ready.

import {
  type Exploration,
  findProducts,
  type KobbleStore,
  type Product,
  runningName,
} from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import { companyOf } from "../../prototypes/copies.ts";
import { productNamedIn } from "./product-of-prototype.ts";
import { keepScreenOfProduct } from "./prototype-screen.ts";
import type { Started } from "./makers.ts";
import type { Made } from "./versions.ts";

// The product the words around a prototype name, among those with a screen;
// none when they name none.
function productOfWords(
  root: string,
  exploration: Exploration,
  made: Made,
  change: string | undefined,
): Product | null {
  const withScreen = findProducts(root).products.filter(
    (product) =>
      product.screen ??
      allKits.some((kit) => kit.kind === product.kind && kit.screen),
  );
  const words = [
    exploration.title,
    runningName(made),
    made.difference ?? "",
    change ?? "",
  ].join(" ");
  return productNamedIn(words, withScreen);
}

// Keeps the screen of the product the prototype is in on it, when known.
export function keepScreenFor(
  on: { root: string; store: () => KobbleStore; onChange: () => void },
  exploration: Exploration,
  made: Made,
  change: string | undefined,
): void {
  const shownIn = productOfWords(on.root, exploration, made, change);
  if (shownIn) keepScreenOfProduct(on, exploration.id, made.key, shownIn);
}

// What Doodle is told when the copy is ready: where to build, where it
// runs, and what the factory does when the turn ends.
export function readyWords(started: Started, branch: string): string {
  const runs = started.address
    ? `It runs at ${started.address} now (open it in your browser to look; it reloads as you change files).`
    : "It is starting; its address shows on the board once it runs, and the factory checks it starts when you are done.";
  return [
    `${started.fresh ? "The copy of the code is ready" : "Working on the prototype again"}: build in ${started.folder}, on the branch ${branch}, and only there (run commands there with full paths, never starting one with a folder change; never the product's own folder).`,
    runs,
    mockWords(),
    "When you are done, the factory commits what is in the copy and checks the prototype starts and its page answers; do not commit or push yourself.",
    started.demo ? demoWords(started.demo) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

// The app runs on the product's real backend; what is new in it is mocked, as
// files Kobble serves and lists (prototypes/mocks/).
function mockWords(): string {
  return [
    "Use the real backend. Mock only what is new, unless its answer is what they are trying:",
    "such an answer (a price, a free slot) is built in the product's own backend, in the copy, with a test, never in a mock or in the app.",
    "A mock is a file in the copy's `prototype-mocks/` folder, one for each request the backend does not know yet:",
    '`export default { name: "Saving a note", request: "PUT /api/orders/:id/note", takes: "{ note }", gives: "the note",',
    'notYet: "The daily report doesn\'t know it yet.", answer: ({ params, query, body, headers, memory, real }) => ({ status: 200, body }) };`.',
    "`memory` is kept until Start over; `await real()` is the real backend's answer, to add a field to.",
    "When an old part of the product has to use the new data, build that for real too, or say so in `notYet`.",
    "Where the app and its backend are one program, build the request in the copy and write its file without `answer`: it only marks it.",
    "What would leave the computer stays made up and gets a file with just a `name` and `notYet`.",
    "`name` and `notYet` are plain words for the team: the full screen lists them.",
  ].join(" ");
}

// Where what the change needs goes: into the demo every prototype starts
// from, when the project keeps one, so the next prototype has it too.
function demoWords(demo: string): string {
  return [
    `Every prototype starts from the demo kept in \`${demo}\`.`,
    "When the change needs a part of the app set up or made-up rows that the demo lacks, add them there (in the copy),",
    "so this prototype shows them and the next one starts with them; the build carries them.",
    "Only what the change needs, made up and saying so.",
  ].join(" ");
}

// The demo every prototype starts from, when the project names one.
export function demoOf(root: string): { demo?: string } {
  const demo = companyOf(root).prototype?.demo;
  return demo ? { demo } : {};
}
