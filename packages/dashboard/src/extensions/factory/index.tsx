// The Factory on the page: its board (/build) with the count of agreed
// work not done yet in the sidebar, and its blocks on Home: the product in
// a line, what waits, the loop and the reviews; in Settings › Connections,
// the keys the products need; and the page of the tab "Try it" opens. Factory is always
// installed, but it is mounted like any other extension.

import { Columns3 } from "lucide-react";

import type { FactoryState } from "@/api/client";
import { PageCount } from "@/components/layout/page-count";
import type { PageModule, PageProps } from "@/lib/page-module";
import { openCardsOf } from "@/lib/shell-view";

import { FactoryPage } from "./factory-page";
import { LookingBackSetting } from "./looking-back-setting";
import { ProductKeys } from "./setup-keys";
import { TryPage } from "./try-page";
import { tryTabNumber } from "./try-tab";
import {
  LoopBlock,
  ReviewsBlock,
  StatusBlock,
  WaitingBlock,
} from "./home-blocks";

function Page({ state, open }: PageProps) {
  const trying = tryTabNumber(open);
  if (trying !== null) return <TryPage number={trying} />;
  return <FactoryPage state={state} open={open} />;
}

function Count({ state }: Readonly<{ state: FactoryState }>) {
  return <PageCount n={openCardsOf(state.work)} />;
}

export const factory: PageModule = {
  id: "factory",
  pages: [
    {
      id: "build",
      Page,
      // The tab "Try it" opened is a page of its own, without the sidebar.
      fills: (open) => tryTabNumber(open) !== null,
      sidebar: {
        group: "work",
        icon: <Columns3 aria-hidden />,
        color: "var(--stage-factory)",
        Count,
      },
    },
  ],
  blocks: ({ state, input, waiting }) => ({
    status: <StatusBlock state={state} />,
    waiting: <WaitingBlock waiting={waiting} />,
    loop: <LoopBlock input={input} state={state} />,
    reviews: <ReviewsBlock waiting={waiting} addOns={state.addOns} />,
  }),
  settings: (t) => [
    {
      name: t("lookingBack.title"),
      tab: "Advanced",
      body: <LookingBackSetting />,
    },
    {
      name: t("settings.sections.productKeys"),
      tab: "Connections",
      body: <ProductKeys />,
    },
  ],
};
