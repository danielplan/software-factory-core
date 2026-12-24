import { randomUUID } from "node:crypto";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import type { Started } from "./copy-servers.ts";

export type CheckControl = {
  env: Record<string, string>;
  guide: string;
};

type RunningCheck = {
  started: Started[];
  restart: (part: string) => Promise<void>;
};

// Capability for one turn only (the feature check's, or Implement's). It never accepts a port, process id,
// executable, or project path. The launcher owns the requested part.
export async function withCheckControl<T>(
  copy: RunningCheck,
  work: (control?: CheckControl) => Promise<T>,
): Promise<T> {
  // A product that was running already is not the step's: never offered.
  const ids = new Set(
    copy.started.filter((part) => !part.outside).map((part) => part.id),
  );
  if (ids.size === 0) return await work();
  const token = randomUUID();
  const state: RestartState = { active: null, closing: false };
  const server = makeCheckServer(copy, ids, token, state);
  await new Promise<void>((ready, refuse) => {
    server.once("error", refuse);
    server.listen(0, "127.0.0.1", ready);
  });
  const port = (server.address() as AddressInfo).port;
  try {
    return await work({
      env: {
        FACTORY_CHECK_RESTART_URL: "http://127.0.0.1:" + String(port),
        FACTORY_CHECK_RESTART_TOKEN: token,
      },
      guide: [
        "## Restart a product in this step",
        "When a promise requires a restart, or a product does not reload by itself and so does not show your change, use the factory's scoped control. It restarts only a product started for your step, also one that has stopped or failed since. " +
          "It waits until that product answers. A refusal or a failure says why. Other products and fixtures stay running.",
        'Run: curl --fail-with-body --silent --show-error -X POST -H "Authorization: Bearer $FACTORY_CHECK_RESTART_TOKEN" "$FACTORY_CHECK_RESTART_URL/<product-id>"',
        "Use one of these product ids: " +
          [...ids].join(", ") +
          ". Then verify the behavior in the browser.",
      ].join("\n\n"),
    });
  } finally {
    state.closing = true;
    await state.active?.catch(() => undefined);
    await new Promise<void>((resolve) => {
      server.close(() => {
        resolve();
      });
      server.closeAllConnections();
    });
  }
}

type RestartState = { active: Promise<void> | null; closing: boolean };

function makeCheckServer(
  copy: RunningCheck,
  ids: ReadonlySet<string>,
  token: string,
  state: RestartState,
) {
  return createServer((request, response) => {
    const id = request.url?.slice(1) ?? "";
    if (request.headers.authorization !== "Bearer " + token) {
      response.writeHead(403).end();
      return;
    }
    if (state.closing || request.method !== "POST") {
      response.writeHead(404).end();
      return;
    }
    if (!ids.has(id)) {
      refuse(response, copy.started, ids, id);
      return;
    }
    if (state.active) {
      response.writeHead(409).end("A restart is already running.");
      return;
    }
    const started = copy.restart(id);
    state.active = started;
    void started
      .then(
        () => response.writeHead(200).end("The replacement is ready."),
        (error: unknown) =>
          response
            .writeHead(503)
            .end(error instanceof Error ? error.message : String(error)),
      )
      .finally(() => {
        state.active = null;
      });
  });
}

function refuse(
  response: ServerResponse,
  started: Started[],
  ids: ReadonlySet<string>,
  id: string,
): void {
  if (started.some((part) => part.id === id))
    response
      .writeHead(403)
      .end(`${id} was not started by this check, so it is never restarted.`);
  else
    response
      .writeHead(404)
      .end(
        `This check has no product "${id}". It can restart: ${[...ids].join(", ")}.`,
      );
}
