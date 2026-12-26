// What the Expert found as the team sent the plan to be built: its points,
// and the two ways on. Let's settle it brings Doodle back to them; Let Bolt
// decide sends the plan with the points left to the builder. When it could
// not read the plan, it says so and the plan can still be sent. Only the
// newest one still has its buttons.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";

import { useBoardDo } from "../board/frame";
import { Member } from "./expert-member";

type Said = ExplorationPage["talk"]["messages"][number];

export function SendingSaid({
  page,
  said,
}: Readonly<{ page: ExplorationPage; said: Said }>) {
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const failed = said.sending?.failed === true;
  const open =
    page.exploration.status === "exploring" &&
    [...page.talk.messages, ...page.talk.after].findLast(
      (one) => one.sending,
    ) === said;
  return (
    <Member>
      <div className="grid gap-2.5">
        <Markdown text={failed ? t("explore.sending.cannotRead") : said.text} />
        {open && (
          <div className="flex flex-wrap gap-1.5">
            {!failed && (
              <Button
                size="pill-sm"
                variant="outline"
                onClick={() => {
                  void act("say", { text: t("explore.sending.settle") });
                }}
              >
                {t("explore.sending.settle")}
              </Button>
            )}
            <Button
              size="pill-sm"
              disabled={page.handingOff}
              onClick={() => {
                void act("hand-off", {});
              }}
            >
              {failed ? t("explore.sending.anyway") : t("explore.sending.bolt")}
            </Button>
          </div>
        )}
      </div>
    </Member>
  );
}
