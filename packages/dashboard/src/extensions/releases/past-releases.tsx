// The past releases, newest first: each with its number, its date and the
// line saying why; it folds open to show its notes, in the page's language
// when the release has them in it, else in English.

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { Markdown } from "@/components/markdown";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { dayIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";
import { CARD } from "@/components/page-bits";

import { changesOf } from "../../../../core/src/release-changes.ts";
import { Changes } from "./drafted-notes";

type Past = Extract<ReleasesView, { connected: true }>["past"][number];

export function PastReleases({ past }: Readonly<{ past: Past[] }>) {
  const t = useTranslation().t;
  return (
    <section className="mt-8 grid gap-3" aria-labelledby="past-releases">
      <h2 id="past-releases" className="text-[15px] font-semibold">
        {t("releases.past")}
      </h2>
      {past.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          {t("releases.noPast")}
        </p>
      ) : (
        <div className={cn(CARD, "divide-y divide-border")}>
          {past.map((release) => (
            <PastRelease key={release.number} release={release} />
          ))}
        </div>
      )}
    </section>
  );
}

function PastRelease({ release }: Readonly<{ release: Past }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const notes = release.notes[locale] ?? release.notes.en ?? "";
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
        {release.why && (
          <span className="min-w-0 break-words text-muted-foreground">
            {release.why}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="px-5 pb-4 pl-12 text-[13px]">
        <NotesOf notes={notes} />
      </CollapsibleContent>
    </Collapsible>
  );
}

// A past release's notes: its changes grouped like the coming release's,
// the text as written when it has no change lines, or "No notes".
function NotesOf({ notes }: Readonly<{ notes: string }>) {
  const t = useTranslation().t;
  const changes = changesOf(notes);
  if (changes.length > 0) return <Changes changes={changes} />;
  if (notes.trim()) return <Markdown text={notes} />;
  return <p className="text-muted-foreground">{t("releases.noNotes")}</p>;
}
