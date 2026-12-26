// What the Factory page shows about this computer's simulators: whether the
// project has a phone app and what each simulator says, Check again (a real
// start) and Not on this computer.

import { type Available, loadFactory } from "@software-factory/core";

import type { Route } from "../../../http.ts";
import { Refused } from "../../../refused.ts";
import type { Phones } from "./phones.ts";

export function phoneRoutes(
  factory: string,
  available: Available,
  phones: Phones,
): Record<string, Route> {
  const hasPhoneApp = () => {
    const loaded = loadFactory(factory, available);
    return (
      !("problem" in loaded) &&
      loaded.parts.some((part) => part.phone === "expo-go")
    );
  };
  const view = () => ({ phoneApp: hasPhoneApp(), ...phones.status() });
  return {
    "GET /api/kobble/factory/phone": () => {
      const now = view();
      // Everything is there and was never started: found out once, so no
      // computer that works is warned about.
      const untried = now.platforms.find((one) => one.state === "unchecked");
      const none = now.platforms.every((one) => one.state !== "ready");
      if (now.phoneApp && !now.dismissed && none && untried) {
        void phones.check(untried.platform, false);
        return view();
      }
      return now;
    },
    "POST /api/kobble/factory/phone/check": (body) => {
      const { platform } = (body ?? {}) as { platform?: unknown };
      if (platform !== "android" && platform !== "ios")
        throw new Refused("Say which simulator.");
      void phones.check(platform);
      return view();
    },
    "POST /api/kobble/factory/phone/dismiss": () => {
      phones.dismiss();
      return view();
    },
  };
}
