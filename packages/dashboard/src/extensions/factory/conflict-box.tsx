// A card whose pull request clashes with main: one line that says so, Merge
// (main brought in, the clash settled, all tests run, then merged) and
// Resolve (the same without merging), both on the spot; the card then says
// where it is (merging-line.tsx).

import {
  GitMerge,
  LoaderCircle,
  type LucideIcon,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";

export function ConflictBox({ number }: Readonly<{ number: number }>) {
  const t = useTranslation().t;
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const press = (path: "merge" | "resolve") => {
    setAsking(true);
    setProblem(null);
    post(`/api/kobble/factory/${path}`, { number })
      .then(
        () => {
          post("/api/work/refresh").catch(() => undefined);
        },
        (error: unknown) => {
          setProblem(messageOf(error));
        },
      )
      .finally(() => {
        setAsking(false);
      });
  };
  return (
    <span
      className="flex w-full flex-col gap-1.5 rounded-md bg-type-bug/8 px-2 py-1.5 text-xs leading-snug text-type-bug"
      onClick={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
    >
      <span className="flex items-center gap-1.5 font-medium">
        <TriangleAlert
          aria-hidden
          strokeWidth={2}
          className="size-3 flex-none"
        />
        {t("factory.conflict.clashes")}
      </span>
      <span className="flex flex-wrap justify-end gap-1.5">
        <Ask
          busy={asking}
          label={t("factory.conflict.resolve")}
          onPress={() => {
            press("resolve");
          }}
        />
        <Ask
          busy={asking}
          label={t("factory.conflict.merge")}
          icon={GitMerge}
          onPress={() => {
            press("merge");
          }}
        />
      </span>
      {problem && <span className="text-muted-foreground">{problem}</span>}
    </span>
  );
}

function Ask({
  busy,
  label,
  icon: Icon,
  onPress,
}: Readonly<{
  busy: boolean;
  label: string;
  icon?: LucideIcon;
  onPress: () => void;
}>) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onPress}
      className="inline-flex h-[22px] items-center gap-1 rounded-md border border-type-bug/30 bg-card px-2 font-medium text-type-bug hover:bg-type-bug/10 disabled:opacity-60"
    >
      {busy && <LoaderCircle aria-hidden className="size-3 animate-spin" />}
      {!busy && Icon && <Icon aria-hidden strokeWidth={2} className="size-3" />}
      {label}
    </button>
  );
}

// A card whose clash the builder was asked to settle: what happens now.
export function ResolvingLine() {
  const t = useTranslation().t;
  return (
    <span className="flex w-full items-center gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs leading-snug text-muted-foreground">
      <GitMerge aria-hidden strokeWidth={2} className="size-3 flex-none" />
      {t("factory.conflict.resolving")}
    </span>
  );
}
