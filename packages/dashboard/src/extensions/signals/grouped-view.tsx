// Prototype (made-up grouping): signals grouped by kind, each group with
// Hand off, Explore, Dismiss, and one made-up Sieve proposal.
import { useState } from "react";
import type { SignalsView } from "@/api/client";

const KIND: Record<string, string> = {
  bug: "Bug",
  request: "Wish",
  feedback: "Feedback",
  idea: "Wish",
};

export function GroupedView({ data }: Readonly<{ data: SignalsView }>) {
  const [gone, setGone] = useState<Record<string, string>>({});
  const [merged, setMerged] = useState(false);
  const groups = new Map<string, typeof data.signals>();
  for (const s of data.signals) {
    const k = KIND[s.type] ?? "Feedback";
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  return (
    <div className="mx-auto grid max-w-[712px] gap-3 py-8">
      <h1 className="text-[22px] font-semibold">
        Signals <span className="text-[14px] font-normal text-muted-foreground">{groups.size} groups to decide (made-up grouping)</span>
      </h1>
      {[...groups].map(([kind, list]) => (
        <div key={kind} className="rounded-xl border border-[#e6e8ee] bg-white p-4">
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <span className="rounded-full bg-wash px-2 py-0.5 text-wash-foreground">{kind}</span>
            {list.length} signals
          </div>
          <div className="mt-1 text-[15px] font-semibold">
            {list[0].issue?.title ?? list[0].text.slice(0, 70)}
          </div>
          <ul className="mt-2 grid gap-1 text-[13px] text-foreground-2">
            {list.slice(0, 3).map((s) => (
              <li key={s.id}>· {s.issue?.title ?? s.text.slice(0, 80)}</li>
            ))}
          </ul>
          {kind === "Wish" && !merged && (
            <div className="mt-3 flex items-center justify-between rounded-lg bg-[#f5f7ff] px-3 py-2 text-[13px]">
              <span>Sieve suggests: merge with the “Feedback” group (same request).</span>
              <button type="button" className="font-medium text-blue" onClick={() => setMerged(true)}>Confirm</button>
            </div>
          )}
          <div className="mt-3 flex gap-2">
            {gone[kind] ? (
              <span className="text-[13px] text-muted-foreground">{gone[kind]}</span>
            ) : (
              <>
                <button type="button" className="rounded-full bg-foreground px-3.5 py-1.5 text-[13px] font-medium text-white" onClick={() => setGone({ ...gone, [kind]: "Handed off · ~25 min build · goes to To do" })}>Hand off</button>
                <button type="button" className="rounded-full border border-[#e6e8ee] px-3.5 py-1.5 text-[13px] font-medium" onClick={() => setGone({ ...gone, [kind]: "Exploration opened with Doodle" })}>Explore</button>
                <button type="button" className="rounded-full border border-[#e6e8ee] px-3.5 py-1.5 text-[13px] text-muted-foreground" onClick={() => setGone({ ...gone, [kind]: "Dismissed" })}>Dismiss</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
