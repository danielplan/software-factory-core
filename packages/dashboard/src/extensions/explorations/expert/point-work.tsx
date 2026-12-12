// What the Expert did on the board for a point, as its steps tick off inside
// the same card: "✓ Changed note “Orders”", "◌ Asking Tinker to change
// prototype…". While it works, a last step says it is still going.

import type { TFunction } from "i18next";
import { Check, Loader, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Point } from "./expert-face";

type Work = NonNullable<Point["work"]>[number];

export function Work({ point }: Readonly<{ point: Point }>) {
  const t = useTranslation().t;
  const work = point.work ?? [];
  const working = point.state === "doing";
  if (work.length === 0 && !working) return null;
  return (
    <ul
      aria-label={t("expert.steps.label")}
      className="grid gap-1 text-[12.5px] text-foreground-2"
    >
      {work.map((one, at) => (
        <li key={`${String(at)}-${one.name}`} className="flex gap-1.5">
          <Mark done={one.done} failed={one.failed === true} />
          <span className="min-w-0">{words(one, t)}</span>
        </li>
      ))}
      {working && work.every((one) => one.done) && (
        <li className="flex gap-1.5 text-muted-foreground">
          <Mark done={false} failed={false} />
          {t("expert.steps.working")}
        </li>
      )}
    </ul>
  );
}

function Mark({ done, failed }: Readonly<{ done: boolean; failed: boolean }>) {
  if (failed)
    return (
      <TriangleAlert
        aria-hidden
        className="mt-0.5 size-3.5 flex-none text-warning"
      />
    );
  const Icon = done ? Check : Loader;
  return (
    <Icon
      aria-hidden
      className={
        done
          ? "mt-0.5 size-3.5 flex-none text-[#12a594]"
          : "mt-0.5 size-3.5 flex-none text-muted-foreground motion-safe:animate-spin"
      }
    />
  );
}

// One step in words: what the Expert did (or is doing) to which thing.
function words(one: Work, t: TFunction): string {
  const kind = t(`expert.kindName.${one.kind ?? "other"}`, {
    defaultValue: t("expert.kindName.other"),
  });
  if (one.failed) return t("expert.steps.prototype.failed", { name: one.name });
  return t(`expert.steps.${one.act}.${one.done ? "done" : "doing"}`, {
    kind,
    name: one.name,
  });
}
