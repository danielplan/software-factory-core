// The labels of a bug that went to the factory by itself (auto-fix) or came
// back (recurring), as small chips on its card, in Done too.

import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";

export function FixMarks({ marks }: Readonly<{ marks: FactoryCard["marks"] }>) {
  const t = useTranslation().t;
  return marks.map((mark) => (
    <span
      key={mark}
      title={t(`factory.marks.${mark}.why`)}
      className="inline-flex h-5 flex-none items-center rounded-full bg-wash px-2 text-[11.5px] font-medium whitespace-nowrap text-wash-foreground"
    >
      {t(`factory.marks.${mark}.name`)}
    </span>
  ));
}
