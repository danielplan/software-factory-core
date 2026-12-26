// The releases shipped, newest first: each with its number, its date and the
// two main things it brought; it folds open to show its notes, in the page's
// language when the release has them in it, else in English. The latest six,
// then all.

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { dayIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import { changesOf } from "../../../../core/src/release-changes.ts";
import { Changes } from "./changes";
import { askedSomething, highlightsOf } from "./view";

type Past = Extract<ReleasesView, { connected: true }>["past"][number];

const LATEST = 6;

export function PastReleases({ past }: Readonly<{ past: Past[] }>) {
  const t = useTranslation().t;
  const [all, setAll] = useState(false);
  const shown = all ? past : past.slice(0, LATEST);
  return (
    <section className="mt-2 grid gap-3" aria-labelledby="past-releases">
      <h2 id="past-releases" className="text-[15px] font-semibold">
        {t("releases.past")}
      </h2>
      {past.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          {t("releases.noPast")}
        </p>
      ) : (
        <div className={cn(CARD, "divide-y divide-border")}>
          {shown.map((release, at) => (
            <PastRelease
              key={release.number}
              release={release}
              before={past[at + 1]?.number}
            />
          ))}
        </div>
      )}
      {!all && past.length > LATEST && (
        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => {
            setAll(true);
          }}
        >
          {t("releases.showAll", { count: past.length })}
        </Button>
      )}
    </section>
  );
}

function PastRelease({
  release,
  before,
}: Readonly<{ release: Past; before: string | undefined }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const notes = release.notes[locale] ?? release.notes.en ?? "";
  const main = highlightsOf(notes);
  return (
    <Collapsible className="group">
      <CollapsibleTrigger
        aria-label={t("releases.showNotes", { number: release.number })}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3.5 text-left text-[13px] hover:bg-accent/50"
      >
        <ChevronRight
          aria-hidden
          className="size-4 flex-none transition-transform group-data-[state=open]:rotate-90"
        />
        <span className="text-[14px] font-semibold tabular-nums">
          {release.number}
        </span>
        {release.date && (
          <span className="text-muted-foreground">
            {dayIn(locale, release.date)}
          </span>
        )}
        <span className="min-w-0 flex-1 basis-48 break-words text-muted-foreground">
          {main.length > 0 ? main.join(" · ") : t("releases.noNotes")}
        </span>
        {askedSomething(release.number, before) && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
            {t("releases.toDo")}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-3 px-5 pb-4 pl-12 text-[13px]">
        {release.why && (
          <p className="break-words text-muted-foreground">{release.why}</p>
        )}
        <NotesOf notes={notes} />
      </CollapsibleContent>
    </Collapsible>
  );
}

// A past release's notes: its changes like the coming release's, the text as
// written when it has no change lines, or "No notes".
function NotesOf({ notes }: Readonly<{ notes: string }>) {
  const t = useTranslation().t;
  const changes = changesOf(notes);
  if (changes.length > 0) return <Changes changes={changes} />;
  if (notes.trim()) return <Markdown text={notes} />;
  return <p className="text-muted-foreground">{t("releases.noNotes")}</p>;
}
