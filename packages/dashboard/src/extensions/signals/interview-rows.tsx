// The interviews Sieve has not read yet, as rows at the top of the list:
// waiting, being transcribed (with what is going on), being read by Sieve, or
// failed (with why). Once read, their things are in the list and the row is gone.

import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { InterviewView } from "@/api/client";
import { SourceIcon } from "@/components/page-bits";

// What an interview is doing, or why it failed.
function stateWords(one: InterviewView, t: TFunction): string {
  if (one.state === "failed")
    return `${t("signals.interview.failed")} ${one.problem ?? ""}`;
  if (one.doing) return one.doing;
  return t(`signals.interview.${one.state === "read" ? "reading" : one.state}`);
}

export function InterviewRows({
  interviews,
  sorting,
}: Readonly<{ interviews: InterviewView[]; sorting: boolean }>) {
  const t = useTranslation().t;
  // One that was stopped before being read waits with the rest, in the stack.
  const going = interviews.filter(
    (one) => one.state !== "read" && (sorting || one.state !== "reading"),
  );
  if (going.length === 0) return null;
  return (
    <div className="mb-3 overflow-hidden rounded-[16px] border border-border bg-panel">
      {going.map((one) => (
        <div
          key={one.id}
          className="flex items-center gap-3 border-b border-line-soft px-5 py-3 last:border-b-0"
        >
          <SourceIcon source="interview" size={30} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-medium">
              {one.title}
            </span>
            <span
              aria-live="polite"
              className={
                one.state === "failed"
                  ? "block text-[12.5px] text-type-bug"
                  : "block text-[12.5px] text-muted-foreground"
              }
            >
              {stateWords(one, t)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
