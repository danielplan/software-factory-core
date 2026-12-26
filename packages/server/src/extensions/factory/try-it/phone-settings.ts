// The settings of a phone app in a "Try it" copy. The app runs on a phone,
// where the guard of a closed copy (outside/guard.ts) does not reach, so
// every address in the settings Expo builds into it (EXPO_PUBLIC_…) points
// at the copy's own products, at this computer's address on the network, or
// nowhere. They are told twice: to the program, and in a settings file of the
// copy's own, because Expo builds what the files say into the app, whatever
// its program was told.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";

import {
  envOf,
  FACTORY_FOLDER,
  type Part,
  portOf,
} from "@software-factory/core";

// Nothing listens there, on this computer or on the phone.
const NOWHERE = "http://127.0.0.1:9";
// The copy's own file, which Expo reads over every other.
const OWN_FILE = ".env.development.local";
// Expo's order: a later file says it over an earlier one.
const FILES = [".env", ".env.development", ".env.local", OWN_FILE];
const PUBLIC = "EXPO_PUBLIC_";
// A setting that names the app's backend.
const BACKEND = /API|BACKEND|SERVER/;
// Scheme, host with its port, and the rest of an address.
const ADDRESS = /^(https?|wss?):\/\/([^/?#]*)([/?#].*)?$/i;

// What the addresses in the settings may point at.
type Own = {
  // This computer's address on the network; none when devices are not let in.
  host: string | null;
  // The ports the copy's products listen on.
  ports: Set<string>;
  // Where a port named in the project's files is in this copy.
  moved: Map<string, string>;
  // The port of the backend the app needs, none when it needs none.
  backend: string | null;
};

// The copy's parts with each phone app told its settings. `written` are the
// parts as the project's files name them (their own ports), `parts` the
// copy's (moved to ports of its own).
export function phoneSettings(
  copy: string,
  parts: Part[],
  written: Part[],
  host: string | null,
): Part[] {
  const root = join(copy, FACTORY_FOLDER);
  const ports = portsOf(parts, root);
  const moved = movedPorts(written, parts, root);
  const pointedParts = parts.map((part) => {
    if (part.phone !== "expo-go" || !part.run) return part;
    const backend = parts.find(
      (one) => part.dependsOn.includes(one.id) && !one.open,
    );
    const backendPort = backend ? portOf(backend, parts, root) : null;
    const own = {
      host,
      ports,
      moved,
      backend: backendPort === null ? null : String(backendPort),
    };
    const env = envOf(part, parts, root) ?? {};
    const folder = resolve(root, part.folder ?? ".");
    const told = Object.fromEntries(
      Object.entries(publicSettings(folder, env)).flatMap(([key, value]) => {
        const to = pointed(key, value, own);
        return to === value ? [] : [[key, to] as const];
      }),
    );
    writeOwnFile(folder, told);
    return { ...part, env: { ...env, ...told } };
  });
  if (host === null) return pointedParts;
  return pointedParts.map((part) => reachable(part, parts));
}

// A backend a phone app needs listens on every address, so the phone reaches
// it (the kits' backends take HOST, and listen on this computer without it).
function reachable(part: Part, parts: Part[]): Part {
  const needed = parts.some(
    (app) => app.phone === "expo-go" && app.dependsOn.includes(part.id),
  );
  if (!needed || !part.run) return part;
  return { ...part, env: { ...part.env, HOST: "0.0.0.0" } };
}

// What was changed, added to the copy's own file.
function writeOwnFile(folder: string, told: Record<string, string>): void {
  if (Object.keys(told).length === 0) return;
  const file = join(folder, OWN_FILE);
  const all = { ...(existsSync(file) ? settingsIn(file) : {}), ...told };
  const lines = Object.entries(all).map(
    ([key, value]) => `${key}='${value ?? ""}'\n`,
  );
  writeFileSync(file, lines.join(""));
}

const settingsIn = (file: string) => parseEnv(readFileSync(file, "utf8"));

function portsOf(parts: Part[], root: string): Set<string> {
  return new Set(
    parts.flatMap((part) => [
      ...[portOf(part, parts, root)].flatMap((port) =>
        port === null ? [] : [String(port)],
      ),
      ...Object.values(part.extraPorts ?? {}).map(String),
    ]),
  );
}

function movedPorts(
  written: Part[],
  parts: Part[],
  root: string,
): Map<string, string> {
  return new Map(
    written.flatMap((before) => {
      const after = parts.find((one) => one.id === before.id);
      if (!after) return [];
      const main = [portOf(before, written, root), portOf(after, parts, root)];
      const extra = Object.entries(before.extraPorts ?? {}).map(
        ([setting, port]) => [port, after.extraPorts?.[setting] ?? null],
      );
      return [main, ...extra].flatMap(([from, to]) =>
        from && to ? [[String(from), String(to)] as const] : [],
      );
    }),
  );
}

// Every EXPO_PUBLIC_ setting the app would get: its files in the copy, what
// this program was given, and the part's own, the last saying it.
function publicSettings(
  folder: string,
  env: Record<string, string>,
): Record<string, string> {
  const files = FILES.map((name) => join(folder, name))
    .filter((file) => existsSync(file))
    .map(settingsIn);
  const all = Object.assign({}, ...files, process.env, env) as Record<
    string,
    string | undefined
  >;
  return Object.fromEntries(
    Object.entries(all).flatMap(([key, value]) =>
      key.startsWith(PUBLIC) && value !== undefined ? [[key, value]] : [],
    ),
  );
}

// One setting's value as the copy's app may have it: what is not an address
// stays.
function pointed(key: string, value: string, own: Own): string {
  const found = ADDRESS.exec(value.trim());
  if (!found) return value;
  const [, scheme = "", authority = "", rest = ""] = found;
  const copys = atCopy(authority, own);
  if (copys) return `${scheme}://${copys}${rest}`;
  if (BACKEND.test(key) && own.backend)
    return `http://${own.host ?? "localhost"}:${own.backend}${rest}`;
  return NOWHERE;
}

// Where an address of one of the copy's products is for the app; none when
// it names anything else.
function atCopy(authority: string, own: Own): string | null {
  const address = URL.parse(`http://${authority}`);
  if (!address) return null;
  const { hostname: name, port: written } = address;
  const port = own.moved.get(written) ?? written;
  if (!isThisComputer(name, own.host) || !own.ports.has(port)) return null;
  return `${own.host ?? name}:${port}`;
}

function isThisComputer(name: string, host: string | null): boolean {
  const lower = name.toLowerCase();
  if (["localhost", "[::1]", "0.0.0.0", host].includes(lower)) return true;
  if (lower.startsWith("127.")) return true;
  return Object.values(networkInterfaces())
    .flat()
    .some((one) => one?.address === lower);
}
