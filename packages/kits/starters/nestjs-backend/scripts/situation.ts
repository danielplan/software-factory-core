// `npm run situation -- sold-out [address]`: replaces the data of the running
// trial copy with a made-up situation (prototype-world/). It asks the running
// backend, so only the data that backend uses is touched, and the real
// product refuses. The factory's Try it names the situation in
// FACTORY_TRY_SETUP and where the copy runs in FACTORY_URL_<PRODUCT>.
import { readdirSync } from "node:fs";
import { join } from "node:path";

// "sold out, real AI": the last words are the factory's, not the situation's.
const [named = process.env.FACTORY_TRY_SETUP, address] = process.argv.slice(2);
const [asked] = (named ?? "").split(",");
const known = readdirSync(join(import.meta.dirname, "..", "prototype-world"))
  .map((file) => file.replace(/\.json$/, ""))
  .join(", ");

const told = Object.entries(process.env).flatMap(([name, value]) =>
  name.startsWith("FACTORY_URL_") && value ? [value] : [],
);
const addresses = address
  ? [address]
  : [...told, `http://127.0.0.1:${process.env.PORT ?? "3000"}`];

async function load(key: string) {
  let answer = `No backend answers on ${addresses.join(", ")}.`;
  for (const at of addresses) {
    const url = new URL(`/api/situation/${encodeURIComponent(key)}`, at);
    const reply = await fetch(url, { method: "POST" }).catch(() => null);
    if (!reply) continue;
    answer = await reply.text();
    // A page's server may answer 200 to anything: only the backend's own
    // answer names the situation it loaded.
    if (!reply.ok || !answer.startsWith('{"situation":')) continue;
    console.log(`Loaded ${key}: ${answer}`);
    return;
  }
  console.error(`Not loaded: ${answer}`);
  process.exitCode = 1;
}

if (asked) await load(asked);
else {
  console.error(`Name a situation: npm run situation -- <one of ${known}>`);
  process.exitCode = 1;
}
