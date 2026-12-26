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
import { expoUser, openDoor } from "./phone-door.ts";

// A web version of the copy, as the page links it.
export type TryScreen = { name: string; url: string };

// The address Expo Go opens, also as a QR code for the phone's camera, or why
// there is none; with the web version of every product with a page.
export type TryPhone = { screens: TryScreen[] } & (
  { url: string; qr: Qr } | { cannot: "devices-off" | "no-network" | "expo-go" }
);

// `host`: what this program was told when devices are let in (app/reach.ts);
// `address`: this computer's on its network, none without one; `expoUser`:
// who is signed in to Expo here.
export type Network = {
  host: string | null;
  address: string | null;
  expoUser: string | null;
};

export const thisNetwork = (): Network => ({
  host: process.env.FACTORY_LAN_HOST ?? null,
  address: lanAddress(),
  expoUser: expoUser(),
});

export type PhoneOpened = { phone: TryPhone; close: () => Promise<void> };

const nothing = () => Promise.resolve();

// The phone app that runs in the copy, as the owner's phone opens it; none
// for a copy without one. `first`: the web version Try it opens, and `path`
// the page it names in it, opened in the app when that page is the app's.
export async function tryPhone(
  root: string,
  parts: Part[],
  started: Started[],
  network: Network,
  first: { url: string | null; path: string },
): Promise<PhoneOpened | null> {
  const app = parts.find(
    (part) =>
      part.phone === "expo-go" && started.some((one) => one.id === part.id),
  );
  if (!app) return null;
  const screens = webVersions(parts, started, app, first.url);
  const cannot = (why: "devices-off" | "no-network" | "expo-go") => ({
    phone: { cannot: why, screens },
    close: nothing,
  });
  if (needsOwnBuild(resolve(root, app.folder ?? "."))) return cannot("expo-go");
  const address = addressOfPhone(app, started, network.host);
  if (!address || !network.host)
    return cannot(network.address ? "devices-off" : "no-network");
  const way = await wayIn(address, network.host, network.expoUser);
  // Expo Go opens a page of the app at "/--/<path>".
  const own = started.find((one) => one.screen)?.id === app.id;
  const page = own && first.path && first.path !== "/";
  const url = page ? `${way.at}/--${first.path}` : way.at;
  return { phone: { url, qr: qrOf(url), screens }, close: way.close };
}

// Where the code leads: the door that says who is signed in (phone-door.ts),
// or the app itself when nobody is.
async function wayIn(
  address: string,
  host: string,
  user: string | null,
): Promise<{ at: string; close: () => Promise<void> }> {
  if (!user) return { at: address, close: nothing };
  const port = Number(new URL(address.replace("exp:", "http:")).port);
  const door = await openDoor({ port, host, user });
  return { at: `exp://${host}:${String(door.port)}`, close: door.close };
}

// The app's first, so it is the one next to its code.
function webVersions(
  parts: Part[],
  started: Started[],
  app: Part,
  firstUrl: string | null,
): TryScreen[] {
  const screens = started.filter((one) => one.screen);
  const named = screens.map((one, index) => ({
    id: one.id,
    name: parts.find((part) => part.id === one.id)?.name ?? one.id,
    url: index === 0 ? (firstUrl ?? one.address) : one.address,
  }));
  const appFirst = named.toSorted(
    (a, b) => Number(b.id === app.id) - Number(a.id === app.id),
  );
  return appFirst.map(({ name, url }) => ({ name, url }));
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
