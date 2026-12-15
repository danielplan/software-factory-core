// "Add interviews or notes": the page's one blue button at the top, beside
// the filters. It opens the popup that puts something in for Sieve to read.

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AddButton({ onClick }: Readonly<{ onClick: () => void }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex cursor-pointer items-center gap-1.5 rounded-full bg-blue px-3.5 py-1.5 text-[13px] font-medium text-blue-foreground hover:bg-blue/90"
    >
      <Plus aria-hidden className="size-[15px]" strokeWidth={2.2} />
      {t("signals.add.button")}
    </button>
  );
}
