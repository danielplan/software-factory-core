// The label on a thing the Expert added or changed for a point the team said
// Do it to: "Added by the Expert ⌄", small, in its colour. Opened, it says in a
// few words what the Expert did, links back to the point in the chat, and
// offers Keep and Undo. Undo puts the thing back (a prototype's change is
// gone back through its versions, so it only has Keep). A label no one
// decided counts as kept once the exploration moves on: then it is not shown.

import { Check, ChevronDown, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { EXPERT } from "../expert/expert-face";
import { pointAnchor, pointsOf } from "../expert/points";
import type { ThingData } from "./nodes";

export function ExpertLabel({ data }: Readonly<{ data: ThingData }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const [problem, setProblem] = useState<string | null>(null);
  const label = thing.expert;
  if (!label || label.kept === true || page.exploration.status !== "exploring")
    return null;
  const entry = pointsOf(page)
    .find((one) => one.id === label.point)
    ?.work?.find((one) => one.thing === thing.id && !one.decided);
  const act = (what: "keep-change" | "undo") =>
    post(`/api/kobble/explorations/expert/${what}`, {
      id: page.exploration.id,
      point: label.point,
      thing: thing.id,
    }).then(
      () => {
        setProblem(null);
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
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
        <div className="flex gap-1.5">
          <Button
            size="xs"
            onClick={() => {
              void act("keep-change");
            }}
          >
            <Check aria-hidden />
            {t("expert.label.keep")}
          </Button>
          {entry && entry.act !== "prototype" && (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                void act("undo");
              }}
            >
              <Undo2 aria-hidden />
              {t("expert.label.undo")}
            </Button>
          )}
        </div>
        {problem && <p className="text-destructive">{problem}</p>}
      </CollapsibleContent>
    </Collapsible>
  );
}
