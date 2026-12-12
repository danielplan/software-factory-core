// More parts of an Expert's point, opened (expert-said.tsx): the question
// it answers, when the team asked, what it would change, and, for a remark
// with nothing to change, its suggestion, each in a box of its own.

import { CornerDownRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { EXPERT } from "./expert-face";

// What the team asked, in one quiet line above the point.
export function AskedLine({ asked }: Readonly<{ asked?: string }>) {
  const t = useTranslation().t;
  if (!asked) return null;
  const words = asked.replace(/^@Expert\s*/i, "");
  return (
    <p className="flex min-w-0 items-start gap-1.5 text-[12px] text-muted-foreground">
      <CornerDownRight aria-hidden className="mt-0.5 size-3 flex-none" />
      <span className="min-w-0">
        <span className="font-semibold">{t("expert.youAsked")}</span>{" "}
        {words}
      </span>
    </p>
  );
}

// What the Expert would change, in one sentence ("I'd …"), in a box of its
// own.
export function Change({ change }: Readonly<{ change: string }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-0.5 rounded-lg bg-card/80 px-2.5 py-2">
      <span
        className="text-[10.5px] font-semibold tracking-wide uppercase"
        style={{ color: EXPERT.color }}
      >
        {t("expert.changeLabel")}
      </span>
      <p className="text-[12.5px] text-foreground">{change}</p>
    </div>
  );
}

// The suggestion of a remark: what to do, on a soft white ground, its label in the
// Expert's colour.
export function Suggestion({ todo }: Readonly<{ todo: string }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-0.5 rounded-lg bg-card/80 px-2.5 py-2">
      <span
        className="text-[10.5px] font-semibold tracking-wide uppercase"
        style={{ color: EXPERT.color }}
      >
        {t("expert.fixLabel")}
      </span>
      <p className="text-[12.5px] text-foreground">{todo}</p>
    </div>
  );
}
