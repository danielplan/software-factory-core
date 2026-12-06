// The Expert's small things to tidy up on a prototype (cut-off words, text
// hard to read, things out of line), on the prototype's card where they
// are seen, not in the chat: one folded row with its face, how many, and
// Tidy up, which passes them on to be fixed; opened, each thing in a row:
// a picture of what kind it is (cut off, contrast, size …), what the eye
// sees, and the fix under it. From the Expert's newest point on the prototype whose small things
// are not tidied yet.

import {
  AlignLeft,
  ChevronDown,
  Contrast,
  Eye,
  Layers,
  type LucideIcon,
  MoveHorizontal,
  Pointer,
  Scissors,
  Type,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { EXPERT, type Point } from "../expert/expert-face";

// A picture per kind of small thing, so the eye finds it before reading.
const LOOK_ICONS: Record<
  NonNullable<Point["smaller"][number]["look"]>,
  LucideIcon
> = {
  cut: Scissors,
  contrast: Contrast,
  size: Type,
  align: AlignLeft,
  spacing: MoveHorizontal,
  overlap: Layers,
  tap: Pointer,
  other: Eye,
};

// The Expert's newest point on the prototype with small things not
// tidied yet, whatever the team did with the point itself.
function newestUntidied(
  page: ExplorationPage,
  prototype: string,
): Point | null {
  const points = [...page.talk.messages, ...page.talk.after].flatMap((one) =>
    one.point?.prototype === prototype &&
    one.point.tidied !== true &&
    one.point.smaller.some((thing) => thing.area === "screens")
      ? [one.point]
      : [],
  );
  return points.at(-1) ?? null;
}

export function SmallThings({
  page,
  prototype,
}: Readonly<{ page: ExplorationPage; prototype: string }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  const point = newestUntidied(page, prototype);
  const things = point?.smaller.filter((one) => one.area === "screens") ?? [];
  if (!point || things.length === 0) return null;
  return (
    <Collapsible className="nodrag rounded-lg bg-[#f7f4fe] px-2.5 py-1.5">
      <div className="flex items-center gap-2">
        <CollapsibleTrigger className="group flex min-w-0 flex-1 items-center gap-1.5 text-left text-[12px] font-medium text-foreground-2 hover:text-foreground">
          <KoboldHead size={16} hat={EXPERT.hat} color={EXPERT.color} />
          <span className="min-w-0 truncate">
            {t("explore.expert.tidyThings", { count: things.length })}
          </span>
          <ChevronDown
            aria-hidden
            className="size-3.5 flex-none text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
          />
        </CollapsibleTrigger>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            post("/api/kobble/explorations/expert/tidy", {
              id: page.exploration.id,
              point: point.id,
            }).then(
              () => {
                setProblem(null);
              },
              (error: unknown) => {
                setProblem(messageOf(error));
              },
            );
          }}
        >
          {t("explore.expert.tidyUp")}
        </Button>
      </div>
      <CollapsibleContent>
        <ul className="mt-1.5 divide-y divide-[#6d4ad8]/10 rounded-lg bg-card">
          {things.map((one) => {
            const Icon = LOOK_ICONS[one.look ?? "other"];
            return (
              <li key={one.what} className="flex items-start gap-2 px-2 py-1.5">
                <span
                  className="mt-0.5 grid size-5 flex-none place-items-center rounded-full bg-[#f1ecfd]"
                  style={{ color: EXPERT.color }}
                >
                  <Icon aria-hidden className="size-3" />
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-[12px] text-foreground">
                    {one.what}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {one.todo}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
      {problem && <p className="text-[12px] text-destructive">{problem}</p>}
    </Collapsible>
  );
}
