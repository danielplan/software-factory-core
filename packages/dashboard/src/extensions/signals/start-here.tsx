// PROTOTYPE: the 3 signals that matter most, and under "N more" everything
// else, by topic with the source filters.

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import type { SignalRow } from "@/api/client";
import type { SortingView } from "@/api/schemas/signals";
import { prototypeState } from "@/api/prototype-signals";
import { cn } from "@/lib/utils";

import { DoneList } from "./sieve-done";
import { Things } from "./sieve-things";
import { SourceChips } from "./source-chips";
import { ThingRow } from "./thing-row";

const TOP = 3;

export function StartHere({
  sorting,
  byId,
  signals,
  handingOff,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  signals: SignalRow[];
  handingOff: readonly string[];
  onSaid: (said: string) => void;
}>) {
  const [more, setMore] = useState(prototypeState === "more");
  const [source, setSource] = useState<SignalRow["source"] | null>(null);
  const top = sorting.groups.slice(0, TOP);
  const rest = sorting.groups.slice(TOP);
  return (
    <>
      {top.length > 0 && (
        <section>
          <h2 className="mt-2 mb-2.5 text-[13px] font-semibold text-label">
            Start here
          </h2>
          <div className="grid gap-2">
            {top.map((group) => (
              <ThingRow
                key={group.id}
                group={group}
                signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
                planning={false}
                leaving={handingOff.includes(group.id)}
                line={`${String(group.signals.length)} ${group.signals.length === 1 ? "report" : "reports"} · ${group.why}`}
                onSaid={onSaid}
              />
            ))}
          </div>
        </section>
      )}
      {rest.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={more}
            onClick={() => {
              setMore(!more);
            }}
            className="mt-6 flex cursor-pointer items-center gap-1 rounded-md py-0.5 pr-1.5 text-[13px] font-semibold text-label hover:text-foreground"
          >
            <ChevronDown
              aria-hidden
              strokeWidth={2.2}
              className={cn("size-4", !more && "-rotate-90")}
            />
            {rest.length} more
          </button>
          {more && (
            <div className="mt-3">
              <SourceChips
                signals={signals}
                source={source}
                onPick={setSource}
              />
              <Things
                sorting={{ ...sorting, groups: rest }}
                byId={byId}
                waiting={false}
                handingOff={handingOff}
                source={source}
                onSaid={onSaid}
              />
            </div>
          )}
        </>
      ) : (
        <DoneList done={sorting.done} />
      )}
      {sorting.groups.length === 0 && !sorting.sorting && (
        <p className="py-10 text-center text-muted-foreground">
          All gone through.
        </p>
      )}
      {rest.length > 0 && !more && <DoneList done={sorting.done} />}
    </>
  );
}
