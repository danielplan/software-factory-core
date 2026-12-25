// The team's own lines in "How it builds": a choice above the chart
// between every card's line and each of the team's lines (factory/lines.json),
// and what the chosen one is: the label a card carries to walk it and the
// steps it leaves out. The chart then draws the chosen line.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FlowView, TeamLineView } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";

function Choice({
  picked,
  label,
  onPick,
}: Readonly<{ picked: boolean; label: string; onPick: () => void }>) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px]",
        picked
          ? "border-foreground bg-card font-medium"
          : "border-border text-foreground-2 hover:bg-hover",
      )}
      onClick={onPick}
    >
      {picked && <Check aria-hidden className="size-3.5" />}
      {label}
    </button>
  );
}

export function LineChoice({
  view,
  chosen,
  onChoose,
}: Readonly<{
  view: FlowView;
  chosen: TeamLineView | null;
  onChoose: (line: TeamLineView | null) => void;
}>) {
  const t = useTranslation().t;
  if (view.lines.length === 0) return null;
  const nameOf = (id: string) =>
    view.line.find((step) => step.id === id)?.name ?? id;
  return (
    <div className="grid gap-2">
      <div
        role="group"
        aria-label={t("factory.flow.lines")}
        className="flex flex-wrap gap-2"
      >
        <Choice
          picked={chosen === null}
          label={t("factory.flow.everyCard")}
          onPick={() => {
            onChoose(null);
          }}
        />
        {view.lines.map((line) => (
          <Choice
            key={line.id}
            picked={chosen?.id === line.id}
            label={line.name}
            onPick={() => {
              onChoose(line);
            }}
          />
        ))}
      </div>
      {chosen && (
        <p className="text-[13px] text-muted-foreground">
          {chosen.about}{" "}
          {chosen.leaveOut.length > 0 &&
            t("factory.flow.lineAbout", {
              label: chosen.label,
              steps: chosen.leaveOut.map(nameOf).join(", "),
            })}
        </p>
      )}
    </div>
  );
}
