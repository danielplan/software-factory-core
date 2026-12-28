import { MonitorCheck } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { connectBrowser, mayPressNow, onMayPress } from "@/api/page-key";
import { Button } from "@/components/ui/button";

const SAYS = {
  ask: "shell.connect.text",
  opening: "shell.connect.text",
  opened: "shell.connect.opened",
  command: "shell.connect.command",
} as const;

const COMMAND = "npx software-factory kobble page";

// One line while this browser may only look: Kobble's buttons answer only a
// browser the owner let in (api/page-key.ts). Connect has Kobble open the
// owner's browser, and this tab follows by itself.
export function ConnectNotice() {
  const t = useTranslation().t;
  const may = useSyncExternalStore(onMayPress, mayPressNow);
  const [step, setStep] = useState<keyof typeof SAYS>("ask");
  if (may !== false) return null;
  const connect = async () => {
    setStep("opening");
    setStep((await connectBrowser()) ? "opened" : "command");
  };
  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-3 z-[90] mx-auto flex w-fit max-w-[min(560px,calc(100%-2rem))] items-center gap-3 rounded-xl bg-card px-4 py-2.5 text-[13px] shadow-[0_0_0_1px_var(--border),var(--shadow-big)]"
    >
      <MonitorCheck
        className="size-4 flex-none text-muted-foreground"
        aria-hidden
      />
      <span className="min-w-0 break-words">
        {t(SAYS[step], { command: COMMAND })}
      </span>
      <Button
        size="sm"
        disabled={step === "opening"}
        onClick={() => {
          void connect();
        }}
      >
        {t("shell.connect.button")}
      </Button>
    </div>
  );
}
