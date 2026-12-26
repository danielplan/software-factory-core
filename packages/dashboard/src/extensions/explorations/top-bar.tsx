// The bar over an exploration: back, its title, the Plan button, the two
// agents, Drop and Send it to be built.

import { Link } from "react-router";
import { Archive, ChevronLeft, Send } from "lucide-react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage as Page } from "@/api/client";
import { Button } from "@/components/ui/button";

import { AgentButtons } from "./agent-buttons";
import { handOffMissing, missingWords } from "./hand-off-needs";
import { PlanSwitch } from "./plan-switch";
import { pressHandOff } from "./top-bar-press";
import { UnfinishedHandOff, useHandOffWords } from "./unfinished-hand-off";
import { runsApp } from "./running.ts";

// Hand off the agreed prototype, or, without one (an idea that changes no
// screen), the board's agreed choices and notes; off, with the reason in
// words beside it, until the board has them; busy while it is handed off,
// also after the page was opened again.
function HandOffButton({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { board } = page;
  const agreed = board.things.find((one) => runsApp(one) && one.agreed);
  const key = agreed && runsApp(agreed) ? agreed.key : "";
  // What the board still lacks, said next to the button: a switched-off
  // button shows no tooltip, so the words are on the page. Prototypes never
  // made are left out, as the server leaves them out.
  const missing = handOffMissing(board.things, page.unmade);
  const busy = pending === "hand-off" || page.handingOff;
  const words = useHandOffWords(page.exploration, key);
  return (
    <>
      {missing && !busy && (
        <span
          id="hand-off-missing"
          className="max-w-[320px] text-xs leading-snug text-muted-foreground"
        >
          {missingWords(t, missing)}
        </span>
      )}
      <Button
        size="pill-sm"
        busy={busy}
        disabled={missing !== null || pending !== null || page.handingOff}
        aria-describedby={missing ? "hand-off-missing" : undefined}
        onClick={() => {
          pressHandOff(press);
        }}
      >
        <Send aria-hidden />
        <span className="max-sm:sr-only">
          {busy ? t("explore.handingOff") : words}
        </span>
      </Button>
    </>
  );
}

export function TopBar({
  page,
  press,
  pending,
  plan,
  onPlan,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  // The button whose work runs now.
  pending: string | null;
  // The plan shows in place of the board.
  plan: boolean;
  onPlan: () => void;
}>) {
  const t = useTranslation().t;
  const { exploration } = page;
  const open = exploration.status === "exploring";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-border bg-card px-6 py-4 max-sm:px-4 max-sm:py-3">
      <Link
        to="/explorations"
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue"
      >
        <ChevronLeft aria-hidden className="size-[15px]" strokeWidth={2.2} />
        {t("shell.pages.explore")}
      </Link>
      <span className="text-[12.5px] text-muted-foreground">/</span>
      {/* The title keeps a reading width: on a narrow screen the buttons
          go to the next line rather than squeeze it a word per line. */}
      <span
        title={exploration.title}
        className="min-w-40 flex-1 truncate text-[15px] font-semibold"
      >
        {exploration.title}
      </span>
      <UnfinishedHandOff exploration={exploration} />
      {/* The plan and the agents stay once it is sent; only Send is
          replaced by where it went. */}
      <PlanSwitch plan={page.plan} showing={plan} onSwitch={onPlan} />
      <AgentButtons />
      {open ? (
        <>
          <Button
            variant="ring"
            size="pill-sm"
            busy={pending === "drop"}
            disabled={pending !== null}
            onClick={() => {
              press("drop", {});
            }}
          >
            <Archive aria-hidden />
            <span className="max-sm:sr-only">
              {pending === "drop" ? t("explore.dropping") : t("explore.drop")}
            </span>
          </Button>
          {!exploration.question && (
            <HandOffButton page={page} press={press} pending={pending} />
          )}
        </>
      ) : (
        <span className="inline-flex h-[22px] items-center rounded-md bg-wash px-2.5 text-xs font-medium text-wash-foreground">
          {exploration.work
            ? t("explore.handedOffAs", { number: exploration.work })
            : t("explore.dropped")}
        </span>
      )}
    </div>
  );
}
