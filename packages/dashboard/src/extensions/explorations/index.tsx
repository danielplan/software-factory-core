// Explorations on the page: the list and one exploration (/explore,
// /explore/<id>, which fills the window), the count of explorations being
// explored in the sidebar, and its block on Home. Doodle at work on a
// prototype shows in "Your kobolds" through the frame's own line (busy). The app mounts it only
// while Explorations is installed.

import { FlaskConical } from "lucide-react";

import { useExplorations } from "@/api/use-explorations";
import { PageCount } from "@/components/layout/page-count";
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
      // A change Sprocket hands to Doodle is planned in Sprocket's window.
      Dock: ExplorationDock,
    },
  ],
  blocks: ({ state, input }) => ({
    exploring: <ExploringBlock input={input} addOns={state.addOns} />,
  }),
  settings: (t) => [
    {
      name: t("expert.rules.title"),
      tab: "AI models",
      body: <HouseRulesCard />,
    },
  ],
};
