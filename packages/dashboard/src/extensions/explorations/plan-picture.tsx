// A picture in the plan: what the card it points at shows now, followed while
// exploring and as it was once the exploration is sent (its board is read
// only). A click shows the card on the board.

import { Image } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { CardContent } from "./board/card-content";
import { BoardClosed } from "./board/closed.ts";
import { planPicture } from "./plan-pieces.ts";

export function PlanPicture({
  page,
  card,
  caption,
  onShow,
}: Readonly<{
  page: ExplorationPage;
  card: string;
  caption: string;
  onShow: () => void;
}>) {
  const t = useTranslation().t;
  const shows = planPicture(page.board.things, card, page.exploration.id);
  const name = t("explore.card.pictureOf", { caption });
  return (
    <figure className="m-0 grid gap-1.5">
      {shows && (
        // Looked at, not used: what is tapped on a card is said on the board.
        <div
          inert
          className="overflow-hidden rounded-xl border border-line-soft bg-card p-3"
        >
          {shows.kind === "app" ? (
            <img src={shows.src} alt={caption} className="w-full" />
          ) : (
            <BoardClosed value>
              <CardContent
                card={shows.card}
                exploration={page.exploration.id}
                tokens={page.look}
                onNeed={() => undefined}
              />
            </BoardClosed>
          )}
        </div>
      )}
      <figcaption>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-left text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
          onClick={onShow}
        >
          <Image aria-hidden className="size-3.5" />
          {name}
        </button>
      </figcaption>
    </figure>
  );
}
