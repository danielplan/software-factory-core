import { Loader2, WifiOff } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BrowserRouter } from "react-router";

import { useFactoryState } from "@/api/live";
import { Toaster } from "@/components/ui/sonner";
import { Dashboard } from "./router";

import { setBrand } from "@/lib/brand";

import { ConnectNotice } from "./connect-notice";
import { ProjectGate } from "./project-gate";
import { StaleNotice } from "./stale-notice";
import { TryingNotice } from "./trying-notice";

// The whole page: the dashboard (it asks for the company first when there
// is none), a line at the top while the factory's window is closed, and a
// full cover while the factory updates: nothing can be clicked until the new
// factory answers (api/page-build.ts).
export function App() {
  return (
    <>
      <ConnectNotice />
      <ProjectGate>
        <FactoryApp />
      </ProjectGate>
    </>
  );
}

function FactoryApp() {
  const { state, connected, problem, updating } = useFactoryState();
  const t = useTranslation().t;
  const company = state?.mode === "factory" ? state.company : null;
  useEffect(() => {
    setBrand(company?.name ?? null, company?.brand);
  }, [company?.name, company?.brand]);
  return (
    <div className="min-h-dvh bg-ground">
      {updating && (
        <div
          role="alert"
          className="fixed inset-0 z-[100] flex items-center justify-center gap-2 bg-ground text-muted-foreground"
        >
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {t("shell.updating")}
        </div>
      )}
      <StaleNotice />
      <TryingNotice />
      {!connected && (
        <div
          role="alert"
          className="fixed inset-x-0 top-3 z-50 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl bg-card px-4 py-2.5 text-[13px] text-muted-foreground shadow-[0_0_0_1px_var(--border),var(--shadow-big)]"
        >
          <WifiOff className="size-4 flex-none" aria-hidden />
          {t("shell.closed")}
        </div>
      )}
      {state === null && (
        <p
          role={problem ? "alert" : undefined}
          className="pt-[30vh] text-center text-muted-foreground"
        >
          {problem ?? t("shell.opening")}
        </p>
      )}
      {state && (
        // Normal addresses (/explore/X-1); a page shows at once, without
        // React's transitions keeping the last one on screen. Inert while
        // the cover is up: no click, no key reaches it.
        <div inert={updating}>
          <BrowserRouter useTransitions={false}>
            <Dashboard state={state} />
            {/* Once, here: a toast outlives the window that made it. */}
            <Toaster />
          </BrowserRouter>
        </div>
      )}
    </div>
  );
}
