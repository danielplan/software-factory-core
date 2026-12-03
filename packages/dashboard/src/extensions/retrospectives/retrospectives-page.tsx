// Retrospectives: after each card is built, a kobold looks back at what the
// agents did and names what went oddly. On top, when it last looked and
// Look back now; the switch that sends the factory's findings to Kobble by
// themselves; then the findings to look at, each with where it belongs and
// the buttons to send it there or dismiss it; below, what was sent (with
// its link) and, folded, what was dismissed.

import { ChevronRight, LoaderCircle, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type RetrospectivesView } from "@/api/client";
import { useRead } from "@/api/query";
import { retrospectivesViewSchema } from "@/api/schemas/retrospectives";
import { PageHead } from "@/components/layout/page-head";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { momentIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import { type Act, DoneFinding, OpenFinding } from "./finding-rows";
import { groupsOf, statusOf } from "./view";

// A button's request, with its problem shown above the findings.
function useAct() {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const act = async (key: string, path: string, body: unknown) => {
    setBusy(key);
    setProblem(null);
    try {
      await post(path, body);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(null);
    }
  };
  return { busy, problem, act };
}

export function RetrospectivesPage() {
  const t = useTranslation().t;
  const read = useRead("/api/kobble/retrospectives", retrospectivesViewSchema);
  const { busy, problem, act } = useAct();
  const view = read.data;
  return (
    <>
      <PageHead
        title={t("shell.pages.retrospectives")}
        about={t("retrospectives.about")}
        actions={
          view && (
            <Button
              size="sm"
              disabled={view.looking}
              onClick={() =>
                void act("look", "/api/kobble/retrospectives/look", {})
              }
            >
              {view.looking ? (
                <LoaderCircle aria-hidden className="size-4 animate-spin" />
              ) : (
                <RotateCcw aria-hidden className="size-4" />
              )}
              {t("retrospectives.lookNow")}
            </Button>
          )
        }
      />
      {read.problem && (
        <ProblemBox
          title={t("retrospectives.couldNotRead")}
          text={read.problem}
        />
      )}
      {!view && !read.problem && (
        <p
          role="status"
          className="flex items-center gap-2 text-[13px] text-muted-foreground"
        >
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {t("retrospectives.reading")}
        </p>
      )}
      {view && (
        <div className="grid gap-6">
          <StatusLine view={view} />
          {view.problem && (
            <ProblemBox
              title={t("retrospectives.lookFailed")}
              text={view.problem}
            />
          )}
          {problem && (
            <ProblemBox title={t("retrospectives.didNotWork")} text={problem} />
          )}
          <SendSwitch
            on={view.sendToKobble}
            busy={busy === "switch"}
            onChange={(on) =>
              void act("switch", "/api/kobble/retrospectives/send-to-kobble", {
                on,
              })
            }
          />
          <Findings view={view} busy={busy} act={act} />
        </div>
      )}
    </>
  );
}

type View = RetrospectivesView;

function StatusLine({ view }: Readonly<{ view: View }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const status = statusOf(view);
  return (
    <p role="status" className="text-[13px] text-muted-foreground">
      {status.kind === "looking" && t("retrospectives.status.looking")}
      {status.kind === "never" &&
        t("retrospectives.status.never", { count: view.waiting })}
      {status.kind === "looked" &&
        t("retrospectives.status.looked", {
          at: momentIn(locale, status.at),
          count: status.waiting,
        })}
    </p>
  );
}

function SendSwitch({
  on,
  busy,
  onChange,
}: Readonly<{ on: boolean; busy: boolean; onChange: (on: boolean) => void }>) {
  const t = useTranslation().t;
  return (
    <div className={cn(CARD, "flex items-start gap-3 px-5 py-4")}>
      <Switch
        id="send-to-kobble"
        className="mt-0.5"
        checked={on}
        disabled={busy}
        onCheckedChange={onChange}
      />
      <label htmlFor="send-to-kobble" className="grid gap-0.5 text-[13px]">
        <span className="font-medium">
          {t("retrospectives.sendToKobble.title")}
        </span>
        <span className="text-muted-foreground">
          {t("retrospectives.sendToKobble.about")}
        </span>
      </label>
    </div>
  );
}

function Findings({
  view,
  busy,
  act,
}: Readonly<{ view: View; busy: string | null; act: Act }>) {
  const t = useTranslation().t;
  const groups = groupsOf(view);
  return (
    <>
      <section className="grid gap-3" aria-labelledby="open-findings">
        <h2 id="open-findings" className="text-[15px] font-semibold">
          {t("retrospectives.open")}
        </h2>
        {groups.open.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">
            {t("retrospectives.noneOpen")}
          </p>
        ) : (
          groups.open.map((finding) => (
            <OpenFinding
              key={finding.id}
              finding={finding}
              signals={view.signals}
              busy={busy}
              act={act}
            />
          ))
        )}
      </section>
      {groups.sent.length > 0 && (
        <section className="grid gap-3" aria-labelledby="sent-findings">
          <h2 id="sent-findings" className="text-[15px] font-semibold">
            {t("retrospectives.sent")}
          </h2>
          <div className={cn(CARD, "divide-y divide-border")}>
            {groups.sent.map((finding) => (
              <DoneFinding key={finding.id} finding={finding} />
            ))}
          </div>
        </section>
      )}
      {groups.dismissed.length > 0 && (
        <Collapsible className="group grid gap-3">
          <CollapsibleTrigger className="flex items-center gap-2 text-left text-[15px] font-semibold">
            <ChevronRight
              aria-hidden
              className="size-4 transition-transform group-data-[state=open]:rotate-90"
            />
            {t("retrospectives.dismissed", { count: groups.dismissed.length })}
          </CollapsibleTrigger>
          <CollapsibleContent className={cn(CARD, "divide-y divide-border")}>
            {groups.dismissed.map((finding) => (
              <DoneFinding
                key={finding.id}
                finding={finding}
                busy={busy}
                act={act}
              />
            ))}
          </CollapsibleContent>
        </Collapsible>
      )}
    </>
  );
}
