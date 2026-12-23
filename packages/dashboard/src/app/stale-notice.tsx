import { RefreshCw, RotateCw } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { onStaleNotice, staleNoticeShown } from "@/api/stale-build";
import { Button } from "@/components/ui/button";

// One line when a file of the page is gone because Kobble was rebuilt and
// reloading once did not help (api/stale-build.ts).
export function StaleNotice() {
  const t = useTranslation().t;
  const shown = useSyncExternalStore(onStaleNotice, staleNoticeShown);
  if (!shown) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-3 z-[90] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl bg-card px-4 py-2.5 text-[13px] shadow-[0_0_0_1px_var(--border),var(--shadow-big)]"
    >
      <RefreshCw
        className="size-4 flex-none text-muted-foreground"
        aria-hidden
      />
      {t("shell.stale.text")}
      <Button
        size="sm"
        onClick={() => {
          window.location.reload();
        }}
      >
        <RotateCw aria-hidden />
        {t("shell.stale.reload")}
      </Button>
    </div>
  );
}
