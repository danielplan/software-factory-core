// This computer's first address on the local network, none without one.

import { networkInterfaces } from "node:os";

export function lanAddress(): string | null {
  const lan = Object.values(networkInterfaces())
    .flat()
    .find((one) => one && one.family === "IPv4" && !one.internal);
  return lan?.address ?? null;
}
