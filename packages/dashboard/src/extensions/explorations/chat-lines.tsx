// Two lines under the talk: on a phone, "Show me" goes to the card Doodle
// points at; once it is sent, a line says so and links the card.

import { Eye, Send } from "lucide-react";
import { use } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";

import { cardAddress } from "./hand-off-toast";
import { useShowOnBoard } from "./show-on-board";
import { PlanShown } from "./show-plan";

export function ShowMe({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const show = useShowOnBoard();
  const planShown = use(PlanShown);
  const pointed = page.talk.pointed;
  if (!pointed) return null;
  return (
    <Button
      size="pill-sm"
      variant="outline"
      className="w-fit lg:hidden"
      onClick={() => {
        planShown(false);
        show(pointed.thing);
      }}
    >
      <Eye aria-hidden />
      {t("explore.sending.showMe")}
    </Button>
  );
}

export function SentLine({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const { status, work } = page.exploration;
  if (status !== "handed-off" || !work) return null;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-foreground-2">
      <Send aria-hidden className="size-3.5" />
      {t("explore.handedOffAs", { number: work })}
      <Link
        to={cardAddress(work)}
        className="font-semibold text-blue hover:underline"
      >
        {t("explore.handedToastLink")}
      </Link>
    </p>
  );
}
