// The mock server as its own program, beside a prototype: what the mock files
// run is the prototype's code, so it runs closed like the rest of it
// (closed-copy.ts), never inside Kobble. Kobble tells it where the real
// backend is; it tells Kobble its port and the list of what is mocked.

import { entryOf, loadMocks, signatureOf } from "./files.ts";
import { mockServer } from "./serve.ts";

const env = process.env;
const folder = env.MOCKS_FOLDER ?? "";
let backend: string | null = null;

const server = mockServer({
  folder,
  memory: env.MOCKS_MEMORY ?? "",
  backend: () => backend,
  ...(env.FACTORY_LAN_HOST ? { hosts: [env.FACTORY_LAN_HOST] } : {}),
});
// A phone on the network reaches it where the owner's devices are let in.
const host = env.FACTORY_LAN_HOST ? "0.0.0.0" : "127.0.0.1";

let told: string | null = null;
const tell = async () => {
  const now = signatureOf(folder);
  if (now === told) return;
  told = now;
  process.send?.({ list: (await loadMocks(folder)).map(entryOf) });
};

// Said in this order, so the list is never told to somebody who does not yet
// know the server.
const listening = () => {
  const address = server.address();
  if (address && typeof address === "object")
    process.send?.({ port: address.port });
  void tell();
  setInterval(() => void tell(), 500);
};
// The port it had before, so an app still running finds it; any other when
// that one is taken.
server.once("error", () => server.listen(0, host, listening));
server.listen(Number(env.MOCKS_PORT ?? 0), host, listening);

process.on("message", (message: { backend?: string }) => {
  if (message.backend) backend = message.backend;
});
process.on("disconnect", () => process.exit(0));
