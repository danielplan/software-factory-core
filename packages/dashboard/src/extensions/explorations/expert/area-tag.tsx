// A point's area, as a small tag: product, screens or tech.

import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { AREA_TINTS, type Point } from "./expert-face";

export function AreaTag({ area }: Readonly<{ area: Point["area"] }>) {
  const t = useTranslation().t;
  return (
    <span
      className={cn(
        "mr-1.5 inline-block rounded-[5px] px-1.5 py-px align-[1px] text-[10.5px] font-semibold",
        AREA_TINTS[area],
      )}
    >
      {t(`explore.expert.area.${area}`)}
    </span>
  );
}
