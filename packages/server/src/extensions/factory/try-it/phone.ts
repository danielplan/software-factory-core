// The owner's phone for a phone app in Try it: the address Expo Go opens,
// as the System tab's "On your phone" gives it (launcher part-light.ts),
// or why there is none.

import type { Part } from "@software-factory/core";
import { newPartLight, phoneOf } from "@software-factory/launcher";
import { resolve } from "node:path";

import { lanAddress } from "../../../lan-address.ts";
import { type Qr, qrOf } from "../../../qr.ts";
import type { Started } from "../builder/copy-servers.ts";
import { needsOwnBuild } from "./expo-go.ts";

// Also as a QR code, for the phone's camera.
export type TryPhone =
  | { url: string; qr: Qr }
  | { cannot: "devices-off" | "no-network" | "expo-go" };

// `host`: what this program was told when devices are let in (app/reach.ts);
// `address`: this computer's on its network, none without one.
export type Network = { host: string | null; address: string | null };

export const thisNetwork = (): Network => ({
  host: process.env.FACTORY_LAN_HOST ?? null,
  address: lanAddress(),
});

// The phone app that runs in the copy, as the owner's phone opens it; none
// for a copy without one. `open`: the page Try it names, opened in the app
// when that page is the app's.
export function tryPhone(
  root: string,
  parts: Part[],
  started: Started[],
  network: Network,
  open: string,
): TryPhone | null {
  const app = parts.find(
    (part) =>
      part.phone === "expo-go" && started.some((one) => one.id === part.id),
  );
  if (!app) return null;
  if (needsOwnBuild(resolve(root, app.folder ?? ".")))
    return { cannot: "expo-go" };
  const address = addressOfPhone(app, started, network.host);
  if (!address)
    return { cannot: network.address ? "devices-off" : "no-network" };
  // Expo Go opens a page of the app at "/--/<path>".
  const first = started.find((one) => one.screen)?.id === app.id;
  const url = first && open && open !== "/" ? `${address}/--${open}` : address;
  return { url, qr: qrOf(url) };
}

function addressOfPhone(
  app: Part,
  started: Started[],
  host: string | null,
): string | null {
  const running = started.find((one) => one.id === app.id);
  if (!host || !running) return null;
  const port = Number(new URL(running.address).port);
  const light = { ...newPartLight(app), light: "running" as const };
  return phoneOf(app, light, port, host);
}
