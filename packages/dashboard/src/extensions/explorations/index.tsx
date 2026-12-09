// Explorations on the page: the list and one exploration (#explore,
// #explore/<id>, which fills the window), the count of explorations being
// explored in the sidebar, Tinker's live line for "Your kobolds", and its
// block on Home. The app mounts it only
// while Explorations is installed.

import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useExplorations } from "@/api/use-explorations";
import { PageCount } from "@/components/layout/page-count";
import { useReport } from "@/lib/meet";
import { madeLast, makerNow } from "@/lib/meet-view";
import type { PageModule, PageProps } from "@/lib/page-module";

import { ExplorationDock } from "./dock";
import { ExplorationPage } from "./exploration-page";
import { ExplorationsPage } from "./explorations-page";
import { HouseRulesCard } from "./expert/house-rules-card";
import { ExploringBlock } from "./home-block";

function Page({ open }: PageProps) {
  // Keyed by the exploration: going from one to another starts the page
  // afresh, so nothing of the one before (its status, what was attached)
  // carries over; a finished one opened from an open one stays open.
  return open ? <ExplorationPage key={open} id={open} /> : <ExplorationsPage />;
}

function Count() {
  const { data } = useExplorations();
  return <PageCount n={data?.exploring.length ?? 0} />;
}

// Tinker, Doodle's helper: at work while a version is being made.
function Watch() {
  const t = useTranslation().t;
  const { data } = useExplorations();
  const rows = [...(data?.exploring ?? []), ...(data?.waiting ?? [])];
  const now = makerNow(rows.find((row) => row.making)?.making ?? null, t);
  const last = madeLast(rows, t);
  useReport("maker", now || last ? { now, last } : null);
  return null;
}

export const explorations: PageModule = {
  id: "explorations",
  pages: [
    {
      id: "explore",
      Page,
      sidebar: {
        group: "work",
        icon: <FlaskConical aria-hidden />,
        color: "var(--explore)",
        Count,
      },
      // An exploration fills the whole window: its canvas needs the room,
      // and its own bar leads back.
      fills: (open) => open !== null,
      Watch,
      // A change Sprocket hands to Doodle is planned in Sprocket's window.
      Dock: ExplorationDock,
    },
  ],
  blocks: ({ state, input }) => ({
    exploring: <ExploringBlock input={input} addOns={state.addOns} />,
  }),
  settings: (t) => [
    {
      name: t("explore.expert.rules.title"),
      tab: "AI models",
      body: <HouseRulesCard />,
    },
  ],
};
