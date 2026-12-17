import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import { tryingSchema } from "@/api/schemas/factory";

// On a copy of Kobble that "Try it" started for a card: its number and
// version, so no one takes the copy for their own Kobble (the server knows
// from FACTORY_TRY_CARD). Nothing on the owner's own Kobble.
export function TryingNotice() {
  const t = useTranslation().t;
  const trying = useRead("/api/kobble/factory/trying", tryingSchema).data
    ?.trying;
  if (!trying) return null;
  return (
    <div
      role="status"
      title={t("tryIt.trying.note")}
      className="fixed top-3 left-1/2 z-[90] flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-xl bg-card px-3 py-2 text-[13px] font-medium shadow-[0_0_0_1px_var(--border),var(--shadow-big)]"
    >
      <FlaskConical aria-hidden className="size-4 flex-none text-warning" />
      <span>
        {t("tryIt.trying.label", {
          card: trying.card,
          commit: trying.commit,
        })}
      </span>
    </div>
  );
}
