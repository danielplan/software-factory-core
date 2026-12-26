// The coming release, ready to ship: its number and why, Ship as the one
// dark button, what is in it (with a line to change it in words), and
// folded, what was merged and what shipping does.

import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import { useAction } from "./actions";
import { ChangeLine } from "./change-line";
import { Changes } from "./changes";
import { Merged } from "./merged-list";
import { NumberLine } from "./number-line";
import { ParcelHead } from "./parcel-head";
import { WhatHappens } from "./what-happens";

type Connected = Extract<ReleasesView, { connected: true }>;

export function ReadyBox({
  view,
  onShipped,
}: Readonly<{ view: Connected; onShipped: (number: string) => void }>) {
  const t = useTranslation().t;
  const { coming, last, raising } = view;
  const action = useAction();
  const ship = () => {
    const number = coming.next ?? "";
    action.ask("/api/releases", { number, seen: coming.seen }, () => {
      onShipped(number);
    });
  };
  return (
    <section className="grid gap-3" aria-labelledby="coming-release">
      {action.said && (
        <ProblemBox title={t("releases.didNotWork")} text={action.said} />
      )}
      <div className={cn(CARD, "grid gap-5 p-6")}>
        <div className="flex flex-wrap items-start gap-4">
          <ParcelHead size={48} />
          <div className="grid min-w-0 flex-1 basis-48 gap-1">
            <h2
              id="coming-release"
              className="text-[13px] font-medium text-muted-foreground"
            >
              {t("releases.ready")}
            </h2>
            <NumberLine view={view} />
          </div>
          <Button
            variant="default"
            size="pill"
            disabled={action.working}
            onClick={ship}
          >
            {action.working && (
              <LoaderCircle aria-hidden className="animate-spin" />
            )}
            {action.working
              ? t("releases.shipping")
              : t("releases.ship", { number: coming.next })}
          </Button>
        </div>
        <Status packing={coming.packing} raising={raising} />
        <Inside view={view} />
        <div className="grid gap-3 border-t border-border pt-4">
          <Merged merged={coming.merged} last={last} />
          <WhatHappens view={view} />
        </div>
      </div>
    </section>
  );
}

function Status({
  packing,
  raising,
}: Readonly<{ packing: boolean; raising: string | null }>) {
  const t = useTranslation().t;
  if (!packing && raising === null) return null;
  return (
    <p
      role="status"
      className="flex items-center gap-2 text-[13px] text-muted-foreground"
    >
      <LoaderCircle aria-hidden className="size-4 animate-spin" />
      {raising === null
        ? t("releases.packing")
        : t("releases.raising", { number: raising })}
    </p>
  );
}

// What is in it, in the page's language (English when not in it).
function Inside({ view }: Readonly<{ view: Connected }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const { notes, written } = view.coming;
  const own = notes?.[locale];
  const changes = own && own.length > 0 ? own : (notes?.en ?? []);
  return (
    <div className="grid gap-3 border-t border-border pt-5">
      <h3 className="text-[14px] font-semibold">{t("releases.inside")}</h3>
      {changes.length > 0 ? (
        <Changes changes={changes} />
      ) : (
        <p className="text-[13px] text-muted-foreground">
          {t("releases.nothingToTell")}
        </p>
      )}
      {written && notes?.it && notes.de && (
        <p className="text-xs text-muted-foreground">
          {t("releases.alsoWritten")}
        </p>
      )}
      <ChangeLine />
    </div>
  );
}
