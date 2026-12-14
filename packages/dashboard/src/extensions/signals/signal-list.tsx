// The list of signals, newest first: each with its face (the persona's, or
// where it came from), its words and its type.

import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { CARD, FaceOf, SourceIcon, TypeChip } from "@/components/page-bits";
import { StepOf } from "./step";
import { whoOf } from "@/lib/signals-view";

export const signalPath = (id: string | null) =>
  id ? `/signals/${encodeURIComponent(id)}` : "/signals";

export function SignalList({
  all,
  shown,
}: Readonly<{ all: SignalRow[]; shown: string | null }>) {
  const t = useTranslation().t;
  return (
    <nav aria-label={t("signals.newSignals")} className={cn(CARD, "grid")}>
      {all.length === 0 && (
        <p className="p-[50px] text-center text-[13px] text-muted-foreground">
          {t("signals.noneNew")}
        </p>
      )}
      {all.map((one) => (
        <Item key={one.id} signal={one} picked={one.id === shown} />
      ))}
    </nav>
  );
}

// A signal in the list: the persona's face, or where it came from.
function Item({
  signal,
  picked,
}: Readonly<{ signal: SignalRow; picked: boolean }>) {
  const t = useTranslation().t;
  return (
    <Link
      to={signalPath(signal.id)}
      aria-current={picked ? "true" : undefined}
      className={cn(
        "flex items-start gap-3.5 border-t border-border-soft px-5 py-3.5 first:border-t-0 hover:bg-surface",
        picked && "bg-picked hover:bg-picked",
      )}
    >
      {signal.personaFace ? (
        <FaceOf face={signal.personaFace} size={34} />
      ) : (
        <SourceIcon source={signal.source} />
      )}
      <span className="grid min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{whoOf(signal, t)}</span>
          <span className="ml-auto">
            <TypeChip type={signal.type} />
          </span>
        </span>
        <span className="mt-0.5 line-clamp-2 text-foreground-2">
          <Markdown text={signal.text} inline />
        </span>
        <StepOf signal={signal} />
      </span>
    </Link>
  );
}
