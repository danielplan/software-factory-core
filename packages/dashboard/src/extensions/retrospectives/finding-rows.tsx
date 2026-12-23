// One finding on the Retrospectives page: one to look at (where it
// belongs, what happened and why, the lines from the trace folded, and the
// buttons to send it where it goes or dismiss it), and one sent or
// dismissed, in a row with its link or Bring back.

import { ChevronRight, LoaderCircle, Undo2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { Finding } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { momentIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import { type Way, waysOf } from "./view";

// A button's request: its key (what shows it busy), the path and the body.
export type Act = (key: string, path: string, body: unknown) => Promise<void>;

const PLACE_TONES: Record<Finding["where"], string> = {
  factory: "bg-build/10 text-build",
  app: "bg-source-errors/10 text-source-errors",
  unsure: "bg-muted text-muted-foreground",
};

function PlaceChip({ where }: Readonly<{ where: Finding["where"] }>) {
  const t = useTranslation().t;
  return (
    <span
      className={cn(
        "inline-flex h-[22px] flex-none items-center rounded-full px-2.5 text-[11.5px] font-medium whitespace-nowrap",
        PLACE_TONES[where],
      )}
    >
      {t(`retrospectives.places.${where}`)}
    </span>
  );
}

function Meta({ finding }: Readonly<{ finding: Finding }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  return (
    <span className="text-[12.5px] text-muted-foreground">
      {[
        finding.card === null
          ? null
          : t("retrospectives.card", { number: finding.card }),
        t("retrospectives.seen", {
          count: finding.times,
          at: momentIn(locale, finding.last),
        }),
      ]
        .filter(Boolean)
        .join(" · ")}
    </span>
  );
}

export function OpenFinding({
  finding,
  signals,
  busy,
  act,
}: Readonly<{
  finding: Finding;
  signals: boolean;
  busy: string | null;
  act: Act;
}>) {
  const t = useTranslation().t;
  const ways = waysOf(finding, signals);
  const send = (to: Way) => {
    void act(`${finding.id}:${to}`, "/api/kobble/retrospectives/send", {
      id: finding.id,
      to,
    });
  };
  return (
    <article
      className={cn(CARD, "grid gap-3 p-5")}
      aria-labelledby={`finding-${finding.id}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <PlaceChip where={finding.where} />
        <h3 id={`finding-${finding.id}`} className="text-[14px] font-semibold">
          {finding.title}
        </h3>
        <Meta finding={finding} />
      </div>
      <div className="text-[13px]">
        <Markdown text={finding.what} />
      </div>
      {finding.why && (
        <p className="text-[12.5px] text-muted-foreground">{finding.why}</p>
      )}
      {finding.evidence && <Evidence text={finding.evidence} />}
      {finding.where === "app" && !signals && (
        <p className="text-[12.5px] text-muted-foreground">
          {t("retrospectives.noSignals")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {ways.map((way) => (
          <Button
            key={way}
            size="sm"
            disabled={busy !== null}
            onClick={() => {
              send(way);
            }}
          >
            {busy === `${finding.id}:${way}` && (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            )}
            {t(`retrospectives.sendTo.${way}`)}
          </Button>
        ))}
        <Button
          size="sm"
          variant="ghost"
          disabled={busy !== null}
          onClick={() =>
            void act(
              `${finding.id}:dismiss`,
              "/api/kobble/retrospectives/dismiss",
              { id: finding.id },
            )
          }
        >
          <X aria-hidden />
          {t("retrospectives.dismiss")}
        </Button>
      </div>
    </article>
  );
}

function Evidence({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  return (
    <Collapsible className="group">
      <CollapsibleTrigger className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
        <ChevronRight
          aria-hidden
          className="size-3.5 transition-transform group-data-[state=open]:rotate-90"
        />
        {t("retrospectives.evidence")}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-muted px-3 py-2 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">
          {text}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function DoneFinding({
  finding,
  busy,
  act,
}: Readonly<{ finding: Finding; busy?: string | null; act?: Act }>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-[13px]">
      <PlaceChip where={finding.where} />
      <span className="min-w-0 font-medium break-words">{finding.title}</span>
      <Meta finding={finding} />
      <span className="ml-auto flex items-center gap-2">
        {finding.sent &&
          (finding.sent.url ? (
            <a
              href={finding.sent.url}
              target="_blank"
              rel="noreferrer"
              className="text-[12.5px] underline"
            >
              {t(`retrospectives.sentTo.${finding.sent.to}`, {
                ref: finding.sent.ref,
              })}
            </a>
          ) : (
            <Link to="/signals" className="text-[12.5px] underline">
              {t(`retrospectives.sentTo.${finding.sent.to}`, {
                ref: finding.sent.ref,
              })}
            </Link>
          ))}
        {act && finding.status === "dismissed" && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy !== null}
            onClick={() =>
              void act(
                `${finding.id}:restore`,
                "/api/kobble/retrospectives/restore",
                { id: finding.id },
              )
            }
          >
            <Undo2 aria-hidden />
            {t("retrospectives.restore")}
          </Button>
        )}
      </span>
    </div>
  );
}
