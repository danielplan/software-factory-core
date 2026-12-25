// "Add", at the top beside the Sieve button: opens the popup that puts
// something in for Sieve to read.

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AddButton({ onClick }: Readonly<{ onClick: () => void }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel px-3 py-1 text-[12.5px] font-medium hover:bg-hover"
    >
      <Plus aria-hidden className="size-[15px]" strokeWidth={2.2} />
      {t("signals.add.button")}
    </button>
  );
}
