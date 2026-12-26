// What this computer has of a phone simulator, looked up without starting
// anything: Android (its SDK, a virtual phone, the right to use the
// processor's virtualisation) everywhere, the iPhone (Xcode) on a Mac only,
// because Apple's simulator exists nowhere else.

import { accessSync, constants, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export type Platform = "android" | "ios";

// A part a person still has to set up, as the page words it.
export type Missing = "sdk" | "avd" | "kvm" | "xcode";

export type Computer = {
  platform: NodeJS.Platform;
  env: Record<string, string | undefined>;
  home: string;
  exists: (path: string) => boolean;
  list: (folder: string) => string[];
  writable: (path: string) => boolean;
};

export const thisComputer = (): Computer => ({
  platform: process.platform,
  env: process.env,
  home: homedir(),
  exists: existsSync,
  list: (folder) => {
    try {
      return readdirSync(folder);
    } catch {
      return [];
    }
  },
  writable: (path) => {
    try {
      accessSync(path, constants.R_OK | constants.W_OK);
      return true;
    } catch {
      return false;
    }
  },
});

// The kinds of simulator this computer can have at all.
export const possibleOn = (platform: NodeJS.Platform): Platform[] =>
  platform === "darwin" ? ["ios", "android"] : ["android"];

export function sdkFolder({
  platform,
  env,
  home,
}: Pick<Computer, "platform" | "env" | "home">): string {
  const said = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (said) return said;
  if (platform === "darwin") return join(home, "Library", "Android", "sdk");
  if (platform === "win32")
    return join(
      env.LOCALAPPDATA || join(home, "AppData", "Local"),
      "Android",
      "Sdk",
    );
  return join(home, "Android", "Sdk");
}

export function androidPrograms(
  computer: Pick<Computer, "platform" | "env" | "home">,
): { sdk: string; adb: string; emulator: string } {
  const sdk = sdkFolder(computer);
  const exe = computer.platform === "win32" ? ".exe" : "";
  return {
    sdk,
    adb: join(sdk, "platform-tools", `adb${exe}`),
    emulator: join(sdk, "emulator", `emulator${exe}`),
  };
}

export function missingFor(kind: Platform, computer: Computer): Missing[] {
  if (kind === "ios")
    return computer.exists("/Applications/Xcode.app") ? [] : ["xcode"];
  const { adb, emulator } = androidPrograms(computer);
  const missing: Missing[] = [];
  if (!computer.exists(adb) || !computer.exists(emulator)) missing.push("sdk");
  const avds =
    computer.env.ANDROID_AVD_HOME || join(computer.home, ".android", "avd");
  if (!computer.list(avds).some((name) => name.endsWith(".ini")))
    missing.push("avd");
  if (computer.platform === "linux" && !computer.writable("/dev/kvm"))
    missing.push("kvm");
  return missing;
}
