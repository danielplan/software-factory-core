// A running prototype on a phone: the phone's address, as a QR code, with
// what the app needs in it. With several variants, each has its own
// (?variant=B), so each variant's box opens that variant. When the phone can
// reach the factory, the address also carries the prototype's phone link
// (?factory=<address>, phone-links.ts): the app then follows the board, and
// "Show on your phone" switches it in place. Expo Go hands the app only what
// follows `/--/` in an exp:// address, so the values go there.

import type { Board } from "@software-factory/core";

import { qrOf } from "../../qr.ts";
import type { PrototypeMode, VersionRun } from "../../prototypes/mode.ts";
import type { PhoneLinks } from "./phone-links.ts";
import { prototypeOf, runsShown } from "./versions.ts";

// How each prototype of an exploration runs (versions.ts, runsShown), with
// its phones.
export function runsWithPhones(
  board: Board,
  exploration: string,
  mode: PrototypeMode,
  links: PhoneLinks,
): VersionRun[] {
  const runs = runsShown(
    board,
    (key) => mode.runOf(exploration, key),
    mode.view(exploration),
  );
  return withVariantPhones(runs, board, { exploration, links });
}

// Each running prototype's phone addresses, and the phones that follow the
// board; one with no phone, one variant and no link, as it was.
export function withVariantPhones(
  runs: VersionRun[],
  board: Board,
  on?: { exploration: string; links: PhoneLinks },
): VersionRun[] {
  return runs.map((run) => {
    if (!run.phone) return run;
    const variants = prototypeOf(board, run.version)?.variants ?? [];
    const { link, linked } = linkOf(run.version, on);
    const given: Record<string, string> = link ? { factory: link } : {};
    if (!link && variants.length < 2) return run;
    const url = withValues(run.phone.url, given);
    const made: VersionRun = {
      ...run,
      phone: { url, qr: qrOf(url) },
      ...(linked ? { phoneLink: linked } : {}),
    };
    if (variants.length < 2) return made;
    const phones: NonNullable<VersionRun["phones"]> = {};
    for (const { key } of variants) {
      const own = withValues(run.phone.url, { variant: key, ...given });
      phones[key] = { url: own, qr: qrOf(own) };
    }
    return { ...made, phones };
  });
}

// The prototype's link, where its phone reaches it, and the phones that
// follow it now; none without links or a way to reach them.
function linkOf(
  version: string,
  on?: { exploration: string; links: PhoneLinks },
) {
  if (!on) return { link: null, linked: null };
  const { exploration, links } = on;
  const link = links.addressOf(links.codeOf(exploration, version));
  return { link, linked: links.view(exploration, version) };
}

// The address with the values in it; as it is when it cannot be read.
export function withValues(
  url: string,
  values: Record<string, string>,
): string {
  if (Object.keys(values).length === 0) return url;
  try {
    const address = new URL(url);
    if (/^exps?:$/.test(address.protocol) && !address.pathname.includes("/--"))
      address.pathname = `${address.pathname.replace(/\/$/, "")}/--/`;
    for (const [name, value] of Object.entries(values))
      address.searchParams.set(name, value);
    return address.toString();
  } catch {
    return url;
  }
}
