// The Expert looking, because somebody asked or before what they'll get: its
// face moves beside what it looks at. Looking along shows nothing.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { ExpertHead } from "./expert-head";

export type Looking = NonNullable<ExplorationPage["expert"]["looking"]>;

export function ExpertLooking({ looking }: Readonly<{ looking: Looking }>) {
  const t = useTranslation().t;
  let words = t("expert.looking");
  if (looking.kind === "plan") words = t("expert.reading");
  else if (looking.title)
    words = t("expert.lookingAt", { title: looking.title });
  return (
    <p
      role="status"
      className="flex items-center gap-2 text-[13px] font-medium text-[#6d4ad8] motion-safe:animate-rise"
    >
      <ExpertHead size={24} className="flex-none motion-safe:animate-bob" />
      <span>
        {words}
        <span aria-hidden className="ml-1.5 inline-flex gap-0.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="size-1 rounded-full bg-[#6d4ad8]/60 motion-safe:animate-breathe"
              style={{ animationDelay: `${String(dot * 0.2)}s` }}
            />
          ))}
        </span>
      </span>
    </p>
  );
}
