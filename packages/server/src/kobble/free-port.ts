import { type AddressInfo, createServer } from "node:net";

// A port nobody uses now: the system picks one, and it is given back.
export async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((done, fail) => {
    probe.once("error", fail).listen({ port: 0, host: "127.0.0.1" }, done);
  });
  const { port } = probe.address() as AddressInfo;
  await new Promise((done) => probe.close(done));
  return port;
}
