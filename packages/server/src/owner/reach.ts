// The running factory as the owner's assistant reaches it: reads as the page
// reads, presses with the owner token (decision 0072).

import { findFactory } from "@software-factory/core";

import { appToken, OWNER_TOKEN_FILE } from "../app-token.ts";
import { Refused } from "../refused.ts";
import { runningPort } from "./running.ts";

export type Kobble = {
  // The page's address, for links to show the owner.
  address: string;
  read: <T>(path: string) => Promise<T>;
  // A read the page's owner alone may make (the run history).
  readAsOwner: <T>(path: string) => Promise<T>;
  press: <T>(path: string, body: unknown) => Promise<T>;
};

// The project's running factory; refused, saying why, when there is none.
export function kobbleHere(from: string, port?: number): Kobble {
  const factory = findFactory(from);
  if (!factory)
    throw new Refused("There is no factory here: run it in a project.");
  const found = port ?? runningPort(factory);
  if (found === null)
    throw new Refused(
      "The factory is not running: start it in the project (npx software-factory), or give its --port.",
    );
  const address = `http://localhost:${String(found)}`;
  const ask = async <T>(path: string, init: RequestInit): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(`${address}${path}`, init);
    } catch {
      throw new Refused(
        `Nothing answers at ${address}: is the factory running?`,
      );
    }
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    if (!response.ok)
      throw new Refused(
        body.error ?? `The factory said ${String(response.status)}.`,
      );
    return body as T;
  };
  const owner = () => ({
    authorization: `Bearer ${appToken(factory, false, OWNER_TOKEN_FILE)}`,
  });
  return {
    address,
    read: (path) => ask(path, {}),
    readAsOwner: (path) => ask(path, { headers: owner() }),
    press: (path, body) =>
      ask(path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...owner(),
        },
        body: JSON.stringify(body),
      }),
  };
}
