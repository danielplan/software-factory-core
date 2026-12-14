// A version's server that already runs from its copy (the factory started
// again, or the copy's own start went on without it): where it is, and what
// Doodle may name as a version's address.

import { portsRunningIn, runsHere } from "@software-factory/launcher";

import { Refused } from "../refused.ts";
import { answers } from "./mode-process.ts";

// What a local address says.
const LOCAL = new Set(["127.0.0.1", "localhost", "[::1]"]);

// The address of a server that runs from the folder and answers, the lowest
// port first; none when there is none.
export async function runningFrom(folder: string): Promise<string | null> {
  for (const port of portsRunningIn(folder))
    for (const host of ["127.0.0.1", "localhost"]) {
      const url = `http://${host}:${String(port)}`;
      if (await answers(url)) return url;
    }
  return null;
}

// The address Doodle named, when it is a local one served by a program that
// runs from the version's folder (as the launcher asks of a part's port);
// else why not, as a refusal.
export function localAddress(address: string, folder: string): string {
  const url = URL.parse(address);
  if (!url || !["http:", "https:"].includes(url.protocol))
    throw new Refused(
      `“${address}” is not a web address (http://127.0.0.1:5173).`,
    );
  if (!LOCAL.has(url.hostname))
    throw new Refused(
      `${url.hostname} is not on this computer: a prototype runs at a local address (127.0.0.1 or localhost).`,
    );
  const port = Number(url.port);
  if (!port)
    throw new Refused(
      `Give the port the prototype runs on (${url.hostname}:5173).`,
    );
  if (!runsHere(port, folder))
    throw new Refused(
      `No program that runs from this prototype's copy (${folder}) serves port ${String(port)}: only an address served from its own folder is accepted.`,
    );
  return url.toString();
}
