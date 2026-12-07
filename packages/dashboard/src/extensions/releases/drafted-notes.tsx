// The notes the kobold drafted when the team prepared the release, in the
// page's language (English when it has none in it), grouped by kind: New,
// then Changed, then Fixed, each change with its title on a line and its
// text below. They go on the release as they are, with the same notes in
// English, Italian and German.

import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import type { ReleaseChange } from "@/api/schemas/releases";
import { Markdown } from "@/components/markdown";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

type Notes = NonNullable<
  Extract<ReleasesView, { connected: true }>["coming"]["notes"]
>;

const KINDS = ["New", "Changed", "Fixed"] as const;

// Each kind's colour: a dot, and its count on a tint of it.
const KIND_LOOK = {
  New: {
    dot: "bg-[color:var(--solved-foreground)]",
    count: "bg-[color:var(--solved)] text-[color:var(--solved-foreground)]",
  },
  Changed: {
    dot: "bg-[color:var(--build)]",
    count: "bg-[color:var(--build)]/10 text-[color:var(--build)]",
  },
  Fixed: {
    dot: "bg-[color:var(--explore)]",
    count: "bg-[color:var(--explore)]/15 text-[#8a5a00]",
  },
};

export function DraftedNotes({ notes }: Readonly<{ notes: Notes | null }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const own = notes?.[locale];
  const changes = own && own.length > 0 ? own : (notes?.en ?? []);
  if (changes.length === 0)
    return (
      <p className="text-[13px] text-muted-foreground">
        {t("releases.notesListed")}
      </p>
    );
  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h3 className="text-[14px] font-semibold">{t("releases.notes")}</h3>
        <p className="text-[13px] text-muted-foreground">
          {t("releases.notesAbout")}
        </p>
      </div>
      <Changes changes={changes} />
    </div>
  );
}

// A release's changes grouped by kind, New first; shown the same way for
// the coming release and for a past one folded open.
export function Changes({
  changes,
}: Readonly<{ changes: readonly ReleaseChange[] }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-5">
      {KINDS.map((kind) => {
        const ofKind = changes.filter((change) => change.kind === kind);
        if (ofKind.length === 0) return null;
        return (
          <section key={kind} className="grid gap-2.5">
            <h4 className="flex items-center gap-2 text-[13px] font-semibold">
              <span
                aria-hidden
                className={cn("size-2 rounded-full", KIND_LOOK[kind].dot)}
              />
              {t(`releases.kinds.${kind}`)}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11.5px] font-semibold tabular-nums",
                  KIND_LOOK[kind].count,
                )}
              >
                {ofKind.length}
              </span>
            </h4>
            <ul className="grid gap-3 pl-4">
              {ofKind.map((change, index) => (
                <li
                  key={`${change.title}-${String(index)}`}
                  className="grid gap-0.5 text-[13px] leading-relaxed"
                >
                  <span className="font-medium">
                    <Markdown text={change.title.replace(/\.$/, "")} inline />
                  </span>
                  <span className="text-muted-foreground">
                    <Markdown text={change.text} inline />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
