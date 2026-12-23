// The ideas in a prototype's lane the team went on from (lane.ts): each a
// small picture with its name, its changes ("3 changes", newest first,
// each to go back to) and Go back to this idea, which is undo: every idea
// after it goes. The stub lists the folded ones. Names and changes are
// shared with the live ideas (lane-boxes.tsx).

import { History, Layers, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import type { Made } from "./history-rows";
import { backTo, changesOf, type Idea, newestOf } from "./ideas";
import { type LaneBox, rowsOf } from "./lane";
import type { Rect } from "./lane-size";
import { type VersionActs, VersionList, Thumb } from "./prototype-history";

export const placed = (rect: Rect) => ({
  left: rect.x,
  top: rect.y,
  width: rect.width,
  height: rect.height,
});

// The folded ideas: a stub that opens the list of their versions.
export function Earlier({
  ideas,
  rect,
  acts,
}: Readonly<{ ideas: Idea[]; rect: Rect; acts: VersionActs }>) {
  const t = useTranslation().t;
  return (
    <Collapsible className="nodrag nowheel absolute" style={placed(rect)}>
      <CollapsibleTrigger className="grid size-full place-items-center content-center gap-1.5 rounded-[12px] border border-dashed border-line bg-surface/70 p-2 text-center text-xs text-muted-foreground hover:text-foreground">
        <Layers aria-hidden className="size-4" />
        {t("explore.board.ideas.earlier", { count: ideas.length })}
      </CollapsibleTrigger>
      <CollapsibleContent className={LIST}>
        <VersionList rows={rowsOf(ideas)} acts={acts} />
      </CollapsibleContent>
    </Collapsible>
  );
}

const LIST =
  "absolute top-full left-0 z-20 mt-2 w-[380px] rounded-[12px] border border-line-soft bg-card p-2 shadow-[0_12px_32px_-12px_rgb(20_24_36/0.35)]";

// An idea's name: its variant's letter and name, or what it began as.
export function ideaName(box: LaneBox, made: Made): string {
  const { idea } = box;
  const named = idea
    ? newestOf(idea).version.variants?.find((one) => one.key === idea.key)
    : made.variants?.find((one) => one.key === box.variant);
  const words = named?.name ?? (idea ? idea.rows[0].version.what : made.name);
  return box.variant ? `${box.variant} · ${words}` : words;
}

// "3 changes": the idea's changes, newest first, each to go back to.
export function Changes({
  idea,
  acts,
}: Readonly<{ idea: Idea | null; acts: VersionActs }>) {
  const t = useTranslation().t;
  if (!idea || changesOf(idea) === 0) return null;
  return (
    <Collapsible className="nodrag nowheel relative">
      <CollapsibleTrigger className="flex flex-none items-center gap-1 text-xs whitespace-nowrap text-muted-foreground hover:text-foreground">
        <History aria-hidden className="size-3" />
        {t("explore.board.ideas.changes", { count: changesOf(idea) })}
      </CollapsibleTrigger>
      <CollapsibleContent className={LIST}>
        <VersionList rows={rowsOf([idea])} acts={acts} />
      </CollapsibleContent>
    </Collapsible>
  );
}

// An idea the team went on from: a small picture, its name, its changes,
// and Go back to it (every idea after it goes, like undo).
export function FrozenBox({
  box,
  rect,
  made,
  acts,
}: Readonly<{ box: LaneBox; rect: Rect; made: Made; acts: VersionActs }>) {
  const t = useTranslation().t;
  const { idea } = box;
  if (!idea) return null;
  const commit = backTo(idea).version.commit;
  return (
    <article
      aria-label={ideaName(box, made)}
      className="nodrag absolute grid content-start gap-1 rounded-[12px] border border-line-soft bg-card p-2 text-xs shadow-[0_1px_2px_rgb(20_24_36/0.04)]"
      style={placed(rect)}
    >
      <Thumb row={{ ...newestOf(idea), picture: box.picture }} wide />
      <span className="line-clamp-2 font-semibold text-foreground">
        {ideaName(box, made)}
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <Changes idea={idea} acts={acts} />
        <Picked idea={idea} />
      </div>
      {commit && (
        <Button
          size="xs"
          variant="outline"
          className="justify-self-start"
          disabled={!acts.can}
          title={t("explore.board.ideas.goBackHint")}
          onClick={() => {
            acts.onGoBack(commit);
          }}
        >
          <Undo2 aria-hidden />
          {t("explore.board.ideas.goBack")}
        </Button>
      )}
    </article>
  );
}

// What was picked over what, on the idea kept.
export function Picked({ idea }: Readonly<{ idea: Idea | null }>) {
  const t = useTranslation().t;
  if (!idea?.picked) return null;
  return (
    <span className="min-w-0 justify-self-start truncate rounded-full bg-[#e3f5ee] px-1.5 text-[11px] font-medium text-[#197653]">
      {t("explore.board.ideas.kept", {
        kept: idea.picked.version.kept?.key ?? idea.key,
        over: (idea.picked.version.over ?? []).map((one) => one.key).join(", "),
      })}
    </span>
  );
}
