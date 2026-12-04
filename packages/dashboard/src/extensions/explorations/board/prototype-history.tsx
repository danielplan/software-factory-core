// A prototype's history, folded under its card: every version, newest
// first: when, what changed (what was asked, Tinker's own line), its
// picture when one was taken, and the variants chosen over others. Go back
// to this version makes an earlier one the prototype again, as a new
// version on top, so nothing later is lost; asked while Tinker or a persona
// is on the prototype, it waits its turn.

import type { TFunction } from "i18next";
import { Check, ChevronRight, History } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { momentIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import type { HistoryRow } from "./variant-cards";

export function PrototypeHistory({
  rows,
  canGoBack,
  onGoBack,
}: Readonly<{
  rows: HistoryRow[];
  canGoBack: boolean;
  onGoBack: (commit: string) => void;
}>) {
  const t = useTranslation().t;
  const count = rows.filter((row) => row.number !== null).length;
  if (rows.length === 0) return null;
  return (
    <Collapsible className="nodrag nowheel group/history border-t border-line-soft pt-2">
      <CollapsibleTrigger className="flex w-full items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <History aria-hidden className="size-3.5" />
        <span className="font-medium text-foreground">
          {t("explore.board.versions.history")}
        </span>
        {t("explore.board.versions.count", { count })}
        <ChevronRight
          aria-hidden
          className="ml-auto size-3.5 transition-transform group-data-[state=open]/history:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="mt-2 grid max-h-[340px] gap-1.5 overflow-y-auto pr-1">
          {rows.map((row) => (
            <Row
              key={`${row.version.at}-${row.version.commit ?? row.version.kind}`}
              row={row}
              canGoBack={canGoBack}
              onGoBack={onGoBack}
            />
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

function Row({
  row,
  canGoBack,
  onGoBack,
}: Readonly<{
  row: HistoryRow;
  canGoBack: boolean;
  onGoBack: (commit: string) => void;
}>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const { version, number } = row;
  const when = momentIn(locale, version.at);
  if (number === null)
    return (
      <li className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <Check aria-hidden className="size-3 flex-none text-[#197653]" />
        <span className="min-w-0 flex-1">{whatOf(row, t)}</span>
        <span className="flex-none text-faint">{when}</span>
      </li>
    );
  return (
    <li
      className={cn(
        "flex gap-2 rounded-[9px] p-1.5",
        row.current ? "bg-[#e3f5ee]/60" : "hover:bg-surface",
      )}
    >
      <Thumb row={row} />
      <div className="grid min-w-0 flex-1 content-start gap-0.5 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-foreground">
            {t("explore.board.versions.version", { n: number })}
          </span>
          <span className="text-faint">{when}</span>
          {row.current && (
            <span className="ml-auto rounded-full bg-[#e3f5ee] px-1.5 text-[11px] font-medium text-[#197653]">
              {t("explore.board.versions.current")}
            </span>
          )}
        </div>
        <p className="line-clamp-2 text-foreground-2">{whatOf(row, t)}</p>
        {version.said && (
          <p className="line-clamp-2 text-muted-foreground">{version.said}</p>
        )}
        {!row.current && version.commit && (
          <Button
            size="xs"
            variant="outline"
            className="mt-0.5 justify-self-start"
            disabled={!canGoBack}
            title={t("explore.board.versions.goBackHint")}
            onClick={() => {
              onGoBack(version.commit ?? "");
            }}
          >
            {t("explore.board.versions.goBack")}
          </Button>
        )}
      </div>
    </li>
  );
}

// What changed at a version, in the page's language where Kobble words it.
function whatOf(row: HistoryRow, t: TFunction): string {
  const { version } = row;
  const named = (one: { key: string; name: string }) =>
    `${one.key} · ${one.name}`;
  if (version.kind === "chose" && version.kept)
    return t("explore.board.versions.chose", {
      kept: named(version.kept),
      over: (version.over ?? []).map(named).join(", "),
    });
  if (version.kind === "back")
    return row.back === null
      ? t("explore.board.versions.wentBackEarlier")
      : t("explore.board.versions.wentBack", { n: row.back });
  if (version.kind === "made")
    return `${t("explore.board.versions.made")}: ${version.what}`;
  return version.what;
}

function Thumb({ row }: Readonly<{ row: HistoryRow }>) {
  const t = useTranslation().t;
  const box =
    "aspect-[16/10] w-16 flex-none overflow-hidden rounded-[5px] bg-[#f3f4f7] shadow-[0_0_0_1px_var(--line-soft)]";
  if (!row.picture) return <div aria-hidden className={box} />;
  return (
    <img
      src={row.picture}
      alt={t("explore.board.versions.pictureOfVersion", {
        n: row.number ?? 0,
      })}
      loading="lazy"
      className={cn(box, "object-cover object-top")}
    />
  );
}
