// Whether Expo Go can open an app. Expo Go has a fixed set of native parts
// (those Expo lists in bundledNativeModules.json); an app with any other, or
// one that runs while it is in the background, needs a build of its own.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

type Json = Record<string, unknown>;

// What makes a package one with native code.
const NATIVE = ["ios", "android", "expo-module.config.json"];
// The platform itself, and the library of an app with a build of its own.
const PLATFORM = new Set(["expo", "react", "react-native"]);

export function needsOwnBuild(folder: string): boolean {
  return ownNativeParts(folder) || worksInBackground(folder);
}

function ownNativeParts(folder: string): boolean {
  const dependencies = Object.keys(
    (read(join(folder, "package.json"))["dependencies"] ?? {}) as Json,
  );
  if (dependencies.includes("expo-dev-client")) return true;
  const expo = installed(folder, "expo");
  if (!expo) return false;
  const bundled = read(join(expo, "bundledNativeModules.json"));
  // Without Expo's list nothing can be told.
  if (Object.keys(bundled).length === 0) return false;
  return dependencies.some((name) => {
    if (PLATFORM.has(name) || name.startsWith("@expo/") || name in bundled)
      return false;
    const at = installed(folder, name);
    return at !== null && NATIVE.some((one) => existsSync(join(at, one)));
  });
}

// Location in the background, as app.json asks for it.
function worksInBackground(folder: string): boolean {
  const app = read(join(folder, "app.json"))["expo"] as
    | {
        ios?: { infoPlist?: { UIBackgroundModes?: unknown } };
        plugins?: unknown[];
      }
    | undefined;
  const modes = app?.ios?.infoPlist?.UIBackgroundModes;
  if (Array.isArray(modes) && modes.includes("location")) return true;
  return (app?.plugins ?? []).some(
    (plugin) =>
      Array.isArray(plugin) &&
      /BackgroundLocationEnabled":true/.test(JSON.stringify(plugin[1] ?? {})),
  );
}

// Where a package is installed for the app: its own folder's node_modules or
// one above (a workspace).
function installed(folder: string, name: string): string | null {
  for (let at = folder; ; at = dirname(at)) {
    const found = join(at, "node_modules", name);
    if (existsSync(found)) return found;
    if (dirname(at) === at) return null;
  }
}

function read(file: string): Json {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Json;
  } catch {
    return {};
  }
}
