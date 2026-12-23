// A signal handed off or dismissed slides away and the list closes up behind
// it, before it is gone for good.

import { useEffect, useState } from "react";

import type { SortDone, SortGroup } from "@/api/schemas/signals";

import { justGone, withGone } from "./leaving";
import { TypeIcon } from "./thing-type";

// As long as the two animations (motion.css).
const LEAVE_MS = 250;

export function useLeaving(groups: SortGroup[], done: SortDone[]) {
  const [before, setBefore] = useState({ groups, done });
  const [gone, setGone] = useState<{ group: SortGroup; at: number }[]>([]);
  if (before.groups !== groups || before.done !== done) {
    setBefore({ groups, done });
    const went = justGone(before, { groups, done }).map((group) => ({
      group,
      at: before.groups.indexOf(group),
    }));
    if (went.length > 0) setGone([...gone, ...went]);
  }
  useEffect(() => {
    if (gone.length === 0) return;
    const timer = setTimeout(() => {
      setGone([]);
    }, LEAVE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [gone]);
  return {
    shown: withGone(groups, gone),
    gone: new Set(gone.map((one) => one.group.id)),
  };
}

// The card as it was, out of reach, on its way out.
export function LeavingRow({ group }: Readonly<{ group: SortGroup }>) {
  return (
    <div inert className="grid animate-thing-close">
      <div className="min-h-0 overflow-hidden">
        <div className="flex animate-thing-out items-center gap-3 rounded-[14px] border border-border bg-panel px-4 py-3">
          <TypeIcon type={group.type} />
          <span className="min-w-0 flex-1 text-[14.5px] font-medium break-words">
            {group.title}
          </span>
        </div>
      </div>
    </div>
  );
}
