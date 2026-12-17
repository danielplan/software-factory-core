// The situation a card's check describes, made in the copy of Kobble that
// "Try it" started (packages/server/product.json: tryIt.situation): an
// exploration with the idea, ready for Doodle. It is told what the check wrote
// under `### Try it`, `Set up`, in FACTORY_TRY_SETUP, and where the copy's
// server answers in FACTORY_URL_SERVER; it prints `FACTORY_OPEN=<path>`, the
// page to open. Only the copy's own server is spoken to, never another.

const setup = process.env.FACTORY_TRY_SETUP ?? "";
const server = process.env.FACTORY_URL_SERVER ?? "";
if (!server) {
  console.error("The copy's server has no address.");
  process.exit(1);
}

// The idea is what the check put in quotes ("…", “…” or '…'); else the whole
// line, once it says an exploration.
const quoted = /["“”'‘’]([^"“”'‘’]{3,})["“”'‘’]/.exec(setup)?.[1];
const idea =
  quoted ?? setup.replace(/^an? exploration( with( the idea)?)?:?/i, "").trim();
if (!/exploration|idea/i.test(setup) || idea === "") process.exit(0);

const answer = await fetch(new URL("/api/kobble/explorations", server), {
  method: "POST",
  headers: { "content-type": "application/json", "x-software-factory": "1" },
  body: JSON.stringify({ title: idea.slice(0, 80), idea }),
});
const body = await answer.json();
if (!answer.ok) {
  console.error(body.error ?? `The server said ${String(answer.status)}.`);
  process.exit(1);
}
console.log(`FACTORY_OPEN=/explore/${encodeURIComponent(body.exploration.id)}`);
