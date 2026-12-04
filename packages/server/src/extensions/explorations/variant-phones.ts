// Each variant of a running prototype on a phone: the phone's address with
// the variant in it (?variant=B), as a QR code, so each variant's box on
// the board opens that variant on the phone.

import type { Board } from "@software-factory/core";

import { qrOf } from "../../qr.ts";
import type { VersionRun } from "../../prototypes/mode.ts";
import { prototypeOf } from "./versions.ts";

export function withVariantPhones(runs: VersionRun[], board: Board) {
  return runs.map((run) => {
    const variants = prototypeOf(board, run.version)?.variants ?? [];
    if (!run.phone || variants.length < 2) return run;
    const phones: NonNullable<VersionRun["phones"]> = {};
    for (const { key } of variants) {
      const url = variantAddress(run.phone.url, key);
      phones[key] = { url, qr: qrOf(url) };
    }
    return { ...run, phones };
  });
}

// The address with the variant in it; as it is when it cannot be read.
function variantAddress(url: string, variant: string): string {
  try {
    const address = new URL(url);
    address.searchParams.set("variant", variant);
    return address.toString();
  } catch {
    return url;
  }
}
