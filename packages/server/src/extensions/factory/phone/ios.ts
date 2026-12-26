// The iPhone simulator, on a Mac only: an iPhone of the computer's newest
// iOS, its app data cleared, with the app opened in Expo Go. Not yet tried on
// a Mac: the try-out ran on Linux. The simulator shares the Mac's network, so
// what keeps the app to its copy there is the copy's settings alone.

import {
  type App,
  appAddress,
  command,
  type Command,
  type Device,
  PhoneProblem,
} from "./device.ts";

const XCRUN = "/usr/bin/xcrun";
const EXPO_GO = "host.exp.Exponent";

type Listed = { udid: string; name: string; state: string };

// The iPhone to use: one already on is taken only when no other is off.
export function iphoneOf(json: string): Listed | null {
  let devices: Record<string, Listed[]>;
  try {
    devices = (JSON.parse(json) as { devices: typeof devices }).devices;
  } catch {
    return null;
  }
  const phones = Object.entries(devices)
    .filter(([runtime]) => runtime.includes("iOS"))
    .toSorted(([a], [b]) => b.localeCompare(a, "en", { numeric: true }))
    .flatMap(([, list]) => list.filter((one) => one.name.startsWith("iPhone")));
  return phones.find((one) => one.state === "Shutdown") ?? phones[0] ?? null;
}

export async function startIos(
  app: App,
  window: boolean,
  run: Command = command,
): Promise<Device> {
  const simctl = (args: string[], limit?: number) =>
    run(XCRUN, ["simctl", ...args], limit);
  const listed = await simctl(["list", "devices", "available", "-j"]);
  const phone = iphoneOf(listed.output);
  if (!phone)
    throw new PhoneProblem("other", "Xcode has no iPhone simulator.");
  const { udid } = phone;
  const wasOn = phone.state === "Booted";
  const close = async () => {
    if (!wasOn) await simctl(["shutdown", udid]);
  };
  const booted = await simctl(["bootstatus", udid, "-b"], 4 * 60_000);
  if (!booted.ok) {
    await close();
    throw new PhoneProblem("no-boot", booted.output.trim().slice(-300));
  }
  if (window)
    await run("/usr/bin/open", [
      ...["-a", "Simulator", "--args", "-CurrentDeviceUDID", udid],
    ]);
  const open = async () => {
    await simctl(["terminate", udid, EXPO_GO]);
    const opened = await simctl(["openurl", udid, appAddress(app)]);
    if (!opened.ok)
      throw new PhoneProblem("expo-go", opened.output.trim().slice(-300));
  };
  try {
    const go = await simctl(["get_app_container", udid, EXPO_GO]);
    if (!go.ok)
      throw new PhoneProblem("expo-go", "Expo Go is not installed on it.");
    await open();
  } catch (error) {
    await close();
    throw error;
  }
  return { platform: "ios", id: udid, open, onClosed: () => {}, close };
}
