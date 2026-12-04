// A prototype's variant as a card of its own on the board, while there are
// two or more to compare (variant-nodes.ts): its letter and name, how it
// differs in a line, its own screen (that variant live at its own address
// while the prototype runs; its newest picture, or a sketch, until then),
// Open (that variant in a new tab), On your phone (that variant on the
// phone) and Choose this one: it becomes the prototype, the other variants'
// cards go, and the history notes what was chosen over what. It is dragged
// on its own; the data it shows is picked on the prototype's card.

import type { NodeProps } from "@xyflow/react";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { Frame, useBoardDo } from "./frame";
import type { ThingNode } from "./nodes";
import { OnYourPhone } from "./prototype-phone";
import { Shown, shownOf } from "./prototype-view";
import { useShownState } from "./shown-state";
import { VARIANT_WIDTH, variantCardsOf } from "./variant-cards";

export function VariantNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing, page, variant } = data;
  const act = useBoardDo(page.exploration.id);
  const [state] = useShownState(thing.id);
  if (thing.kind !== "prototype") return null;
  const card = variantCardsOf(thing, page.exploration.id).find(
    (one) => one.key === variant,
  );
  if (!card) return null;
  const run = page.runs.find((one) => one.version === thing.key);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const title = `${thing.key} · ${card.key} · ${card.name}`;
  const shown = shownOf(run, thing.opens, { variant: card.key, state });
  const url = shown?.state === "running" ? shown.url : null;
  return (
    <Frame
      data={data}
      title={`${card.key}: ${card.name}`}
      width={VARIANT_WIDTH}
      glow={run?.making === true}
    >
      {card.difference && (
        <p
          title={card.difference}
          className="line-clamp-2 text-xs text-muted-foreground"
        >
          {card.difference}
        </p>
      )}
      <Shown
        run={run}
        shown={shown}
        title={title}
        at={card.key.charCodeAt(0) - 65}
        start={open ? () => act("open", { key: thing.key }) : null}
        picture={card.picture}
      />
      <div className="flex items-center gap-1.5">
        {url && (
          <Button size="sm" variant="outline" asChild>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              title={t("explore.board.versions.openHint", { key: card.key })}
            >
              <ExternalLink aria-hidden />
              {t("explore.board.versions.open")}
            </a>
          </Button>
        )}
        <OnYourPhone run={run} title={title} variant={card.key} />
        <Button
          size="sm"
          className="ml-auto"
          disabled={!open || run?.making === true}
          title={t("explore.board.versions.chooseHint")}
          onClick={() => {
            void act("choose-variant", { key: thing.key, variant: card.key });
          }}
        >
          {t("explore.board.versions.choose")}
        </Button>
      </div>
    </Frame>
  );
}
