// Where things stand, under Doodle's message once everything has settled
// (Doodle done, the Expert has looked, nothing open): what is still open,
// from the plan's unchecked points and the Expert's notes left, so nothing
// gets lost; then what the team can do next: see it on the phone (the
// board moves to the prototype, where its phone is), check the plan, or
// send it to be built, as the top bar's Hand off does (first: the way
// forward).

import { FileText, Send, Smartphone } from "lucide-react";
import { use, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";

import { handOffMissing, missingWords } from "./hand-off-needs";
import { useShowOnBoard } from "./show-on-board";
import { SpecView } from "./spec-view";
import { pressHandOff, TopBarPress } from "./top-bar-press";

type Wrap = NonNullable<ExplorationPage["talk"]["messages"][number]["wrap"]>;

export function WrapUp({
  page,
  wrap,
}: Readonly<{ page: ExplorationPage; wrap: Wrap }>) {
  const t = useTranslation().t;
  const [plan, setPlan] = useState(false);
  const show = useShowOnBoard();
  const top = use(TopBarPress);
  const { things } = page.board;
  const prototype =
    things.find((one) => one.kind === "prototype" && one.agreed) ??
    things.findLast((one) => one.kind === "prototype");
  const missing = handOffMissing(things, page.unmade);
  return (
    <div className="grid gap-2.5">
      {wrap.open.length > 0 && (
        <ul className="grid list-disc gap-0.5 pl-4 text-foreground-2">
          {wrap.open.map((one) => (
            <li key={one}>{one}</li>
          ))}
        </ul>
      )}
      {wrap.next && <p>{wrap.next}</p>}
      <div className="flex flex-wrap gap-1">
        {top && (
          <Button
            size="pill-sm"
            className="px-2 text-[11.5px]"
            disabled={missing !== null || top.pending !== null}
            title={missing ? missingWords(t, missing) : undefined}
            onClick={() => {
              pressHandOff(top.press, t);
            }}
          >
            <Send aria-hidden className="size-3.5" />
            {t("explore.wrap.build")}
          </Button>
        )}
        {prototype && (
          <Button
            size="pill-sm"
            className="px-2 text-[11.5px]"
            variant="outline"
            onClick={() => {
              show(prototype.id);
            }}
          >
            <Smartphone aria-hidden className="size-3.5" />
            {t("explore.wrap.phone")}
          </Button>
        )}
        <Button
          size="pill-sm"
          className="px-2 text-[11.5px]"
          variant="outline"
          onClick={() => {
            setPlan(true);
          }}
        >
          <FileText aria-hidden className="size-3.5" />
          {t("explore.wrap.plan")}
        </Button>
      </div>
      {plan && (
        <SpecView
          page={page}
          onClose={() => {
            setPlan(false);
          }}
        />
      )}
    </div>
  );
}
