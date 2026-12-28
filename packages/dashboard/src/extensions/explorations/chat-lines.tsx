// Under the talk: on a phone, "Show me" goes to the card Doodle points at;
// once the plan is sent, its hand-off card (hand-off-card.tsx).

import { Eye } from "lucide-react";
import { use } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, post } from "@/api/client";
import { ChatTurn } from "@/components/ai-elements/chat";
import { HandOffCard } from "@/components/layout/hand-off-card";
import { Button } from "@/components/ui/button";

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
      size="sm"
      variant="ring"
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

// The plan's hand-off, as one card that changes in place; Try again asks for
// the same once more.
export function Sent({ page }: Readonly<{ page: ExplorationPage }>) {
  const { handOff, id } = page.exploration;
  if (!handOff) return null;
  return (
    <ChatTurn id="hand-off">
      <HandOffCard
        handOff={handOff}
        written={page.exploration.partCards?.[0]}
        onTryAgain={async () => {
          // What goes wrong is said by the card itself.
          await post("/api/kobble/explorations/hand-off", {
            id,
            ...(handOff.split ? { split: true } : {}),
          }).catch(() => undefined);
        }}
      />
    </ChatTurn>
  );
}
