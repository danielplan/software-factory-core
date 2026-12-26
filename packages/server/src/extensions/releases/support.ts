// Releases' plug into Sprocket: no hand-off (a release is the team's to
// make, on its page), only what Sprocket should know and where to take
// them. Heard only while Releases is installed.

import type { SupportPlug } from "../../kobble/support-plug.ts";

export const releasesPlug: SupportPlug = {
  extension: "releases",
  pages: ["shipping"],
  guide:
    "**Shipping** (`/shipping`): Parcel packs what is merged into the next version of each product, with its number, why and notes. Shipping it is the team's: take them there with `go_to` and say to press Ship.",
  handOffs: [],
};
