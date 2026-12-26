// The tab "Try it" opens: a page of Kobble's own (/build/try/<number>) that
// says what is being started until the card's version runs, then goes there.
// What it shows is worked out here; the screen is try-page.tsx.

import type { TryItView, TryPhone } from "../../api/schemas/factory.ts";
import type { SimulatorView } from "../../api/schemas/phone.ts";

export const tryTabPath = (number: number): string =>
  `/factory/try/${String(number)}`;

// The card of the tab the address names (what follows /build/), else null.
export function tryTabNumber(open: string | null): number | null {
  const found = /^try\/(\d+)$/.exec(open ?? "");
  return found ? Number(found[1]) : null;
}

export type TryTab =
  | { show: "starting"; step: TryItView["step"] }
  | { show: "failed"; problem: string }
  | { show: "stopped" }
  | { show: "there"; url: string }
  // A phone app: the tab stays, with its code and the web versions.
  | { show: "phone"; phone: TryPhone; simulator?: SimulatorView };

// `asked`: what the tab's own press was answered, null while it waits. Until
// then whatever the view says may be from before the press (a failure of the
// last try), so it is still starting.
export function tryTabOf(
  view: TryItView | null,
  asked: { problem: string | null } | null,
): TryTab {
  if (asked === null) return { show: "starting", step: null };
  if (asked.problem !== null) return { show: "failed", problem: asked.problem };
  return view ? ofView(view) : { show: "starting", step: null };
}

function ofView(view: TryItView): TryTab {
  const { state, step, url, phone, simulator, problem } = view;
  if (state === "running" && phone !== null)
    return { show: "phone", phone, ...(simulator ? { simulator } : {}) };
  if (state === "failed") return { show: "failed", problem: problem ?? "" };
  if (state === "running" && url !== null) return { show: "there", url };
  if (state === "idle") return { show: "stopped" };
  return { show: "starting", step };
}

// The copy's web version as this device reaches it: a phone or tablet that
// opened Kobble over the network asks this computer, not itself.
export function webAddress(url: string, here: string): string {
  const address = new URL(url);
  const local = (name: string) => ["localhost", "127.0.0.1"].includes(name);
  if (!local(address.hostname) || local(here)) return url;
  address.hostname = here;
  return address.href;
}
