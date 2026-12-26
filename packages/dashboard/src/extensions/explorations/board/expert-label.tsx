// The label of a thing the Expert added or changed for a point: what it did,
// and the way back to the point. Going back is going back to a version.

import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { EXPERT } from "../expert/expert-face";
import { pointAnchor } from "../expert/points";
import type { ThingData } from "./nodes";

export function ExpertLabel({ data }: Readonly<{ data: ThingData }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const label = thing.expert;
  if (!label || label.kept === true || page.exploration.status !== "exploring")
    return null;
  return (
    <Collapsible className="nodrag rounded-lg bg-[#f7f4fe] px-2 py-1">
      <CollapsibleTrigger className="group flex items-center gap-1.5 text-[11.5px] font-semibold text-[#6d4ad8]">
        <KoboldHead size={14} hat={EXPERT.hat} color={EXPERT.color} />
        {t(`expert.label.${label.act}`)}
        <ChevronDown
          aria-hidden
          className="size-3 transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-1.5 pt-1.5 text-[12px]">
        <p className="text-foreground-2">{label.did}</p>
        <button
          type="button"
          className="justify-self-start text-[11.5px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          onClick={() => {
            document
              .getElementById(pointAnchor(label.point))
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        >
          {t("expert.label.point")}
        </button>
      </CollapsibleContent>
    </Collapsible>
  );
}
