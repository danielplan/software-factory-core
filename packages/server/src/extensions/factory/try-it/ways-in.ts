// The ways onto a phone a copy that runs has: the owner's own phone, and
// this computer's simulator. Each closes with the copy.

import type { Part } from "@software-factory/core";

import type { Started } from "../builder/copy-servers.ts";
import type { Phones } from "../phone/phones.ts";
import { phoneAppOf } from "../phone/step.ts";
import { type Network, tryPhone, type TryPhone } from "./phone.ts";
import { OnSimulator } from "./simulator.ts";

type Run = {
  view: { url: string | null; phone: TryPhone | null };
  stop: (() => Promise<void>) | null;
  simulator?: OnSimulator;
};

type Copy = {
  root: string;
  parts: Part[];
  open: { started: Started[]; stop: () => Promise<void> };
  network: Network;
  path: string;
};

export async function openPhone(entry: Run, copy: Copy): Promise<void> {
  const { root, parts, open, network, path } = copy;
  const first = { url: entry.view.url, path };
  const found = await tryPhone(root, parts, open.started, network, first);
  if (!found) return;
  entry.view.phone = found.phone;
  entry.stop = async () => {
    await found.close();
    await open.stop();
  };
}

export function addSimulator(
  entry: Run,
  copy: Copy,
  phones: Phones | undefined,
  changed: () => void,
): void {
  const app = phoneAppOf(copy.root, copy.parts, copy.open.started);
  if (!phones || !app || "why" in app) return;
  const simulator = new OnSimulator({
    phones,
    app: { ...app, path: copy.path },
    changed,
  });
  entry.simulator = simulator;
  const stop = entry.stop;
  entry.stop = async () => {
    await simulator.close();
    await stop?.();
  };
}
