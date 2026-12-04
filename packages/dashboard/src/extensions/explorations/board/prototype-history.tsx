// A prototype's versions as rows (the ones folded on the board, newest
// first): when, what changed (what was asked, Tinker's own line), its
// picture when one was taken, and the variants chosen over others. On an
// earlier version: Explore from here (the next change starts from it, a
// new version beside the current one) and Go back to this version (it is
// the prototype again, as a new version on top, so nothing later is lost;
// asked while Tinker or a persona is on the prototype, it waits its turn).

import type { TFunction } from "i18next";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { momentIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import type { HistoryRow } from "./variant-cards";

// What can be done with an earlier version: going back to it, or
// exploring from it (the next change starts from it).
export type VersionActs = {
  can: boolean;
  onGoBack: (commit: string) => void;
  onExplore: (commit: string) => void;
};

// The versions and choices, newest first, as a list (the folded ones).
export function VersionList({
  rows,
  acts,
  startsFrom,
}: Readonly<{
  rows: HistoryRow[];
  acts: VersionActs;
  startsFrom: string | undefined;
}>) {
  return (
    <ol className="grid max-h-[340px] gap-1.5 overflow-y-auto pr-1">
      {rows.map((row) => (
        <Row
          key={`${row.version.at}-${row.version.commit ?? row.version.kind}`}
          row={row}
          acts={acts}
          startsHere={
            startsFrom !== undefined && row.version.commit === startsFrom
          }
        />
      ))}
    </ol>
  );
}

function Row({
  row,
  acts,
  startsHere,
}: Readonly<{
  row: HistoryRow;
  acts: VersionActs;
  startsHere: boolean;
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
          <VersionButtons
            commit={version.commit}
            acts={acts}
            startsHere={startsHere}
          />
        )}
      </div>
    </li>
  );
}

// Explore from here (or, once picked, back to the current one) and Go
// back, for an earlier version.
export function VersionButtons({
  commit,
  acts,
  startsHere,
}: Readonly<{ commit: string; acts: VersionActs; startsHere: boolean }>) {
  const t = useTranslation().t;
  return (
    <div className="mt-0.5 flex flex-wrap gap-1">
      <Button
        size="xs"
        variant={startsHere ? "secondary" : "outline"}
        disabled={!acts.can}
        title={t(
          startsHere
            ? "explore.board.versions.notHereHint"
            : "explore.board.versions.exploreFromHint",
        )}
        onClick={() => {
          acts.onExplore(startsHere ? "" : commit);
        }}
      >
        {t(
          startsHere
            ? "explore.board.versions.notHere"
            : "explore.board.versions.exploreFrom",
        )}
      </Button>
      <Button
        size="xs"
        variant="outline"
        disabled={!acts.can}
        title={t("explore.board.versions.goBackHint")}
        onClick={() => {
          acts.onGoBack(commit);
        }}
      >
        {t("explore.board.versions.goBack")}
      </Button>
    </div>
  );
}

// What changed at a version, in the page's language where Kobble words it.
export function whatOf(row: HistoryRow, t: TFunction): string {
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

// Its picture: small in a row, the box's width on the board (wide).
export function Thumb({
  row,
  wide = false,
}: Readonly<{ row: HistoryRow; wide?: boolean }>) {
  const t = useTranslation().t;
  const box = cn(
    "aspect-[16/10] flex-none overflow-hidden rounded-[5px] bg-[#f3f4f7] shadow-[0_0_0_1px_var(--line-soft)]",
    wide ? "w-full" : "w-16",
  );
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
