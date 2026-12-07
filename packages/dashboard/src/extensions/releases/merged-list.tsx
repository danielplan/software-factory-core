// The pull requests merged since the last release, folded shut under one
// line with their count: the notes already say what they bring, so the list
// is there to check, not to read.

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { TypeChip } from "@/components/card-type";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type Connected = Extract<ReleasesView, { connected: true }>;

export function Merged({
  merged,
  last,
}: Readonly<{ merged: Connected["coming"]["merged"]; last: string | null }>) {
  const t = useTranslation().t;
  return (
    <Collapsible className="group grid gap-3">
      <CollapsibleTrigger className="flex w-fit items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground">
        <ChevronRight
          aria-hidden
          className="size-4 flex-none transition-transform group-data-[state=open]:rotate-90"
        />
        {t("releases.merged", {
          count: merged.length,
          last,
          context: last ? "since" : undefined,
        })}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="grid gap-1.5 pl-5">
          {merged.map((one) => (
            <li
              key={one.number}
              className="flex flex-wrap items-center gap-2 text-[13px]"
            >
              <TypeChip type={one.type} />
              <span className="min-w-0 break-words">{one.title}</span>
              <a
                href={one.url}
                target="_blank"
                rel="noreferrer"
                title={t("releases.openPullRequest", { number: one.number })}
                aria-label={t("releases.openPullRequest", {
                  number: one.number,
                })}
                className="font-medium text-muted-foreground underline-offset-2 hover:underline"
              >
                {`#${String(one.number)}`}
              </a>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
