// Shipping on the page: its page (/shipping), what Parcel keeps ready and
// what went out. The app mounts it only while Releases is installed.

import { Package } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import { releasesViewSchema } from "@/api/schemas/releases";
import { useReport } from "@/lib/meet";
import type { PageModule } from "@/lib/page-module";

import { ReleasesPage } from "./releases-page";

// Parcel: at work while it packs.
function Watch() {
  const t = useTranslation().t;
  const { data } = useRead("/api/releases", releasesViewSchema);
  const packing = data?.connected === true && data.coming.packing;
  useReport(
    "releaser",
    packing ? { now: t("meet.now.releaser"), last: null } : null,
  );
  return null;
}

export const releases: PageModule = {
  id: "releases",
  pages: [
    {
      id: "releases",
      Page: ReleasesPage,
      sidebar: {
        group: "work",
        icon: <Package aria-hidden />,
        color: "var(--stage-shipping)",
      },
      Watch,
    },
  ],
};
