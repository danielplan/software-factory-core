// "Open on the simulator" in Try it: the card's version in a phone on this
// computer's screen. It asks which phone where there are two kinds, and
// opens the setup popup where there is none.

import { LoaderCircle, MonitorSmartphone } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient } from "@/api/query";
import type { TryItView } from "@/api/schemas/factory";
import type { Platform, SimulatorView } from "@/api/schemas/phone";
import { Button } from "@/components/ui/button";

import { PhoneDialog } from "./phone-setup";

export function OnSimulator({
  number,
  simulator,
}: Readonly<{ number: number; simulator: SimulatorView }>) {
  const t = useTranslation().t;
  const [setUp, setSetUp] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const busy = simulator.state === "waiting" || simulator.state === "starting";
  const open = (platform: Platform) => {
    setChoosing(false);
    setProblem(null);
    post<TryItView>("/api/kobble/factory/try-it/simulator", {
      number,
      platform,
    }).then(
      (view) => {
        queryClient.setQueryData(
          [`/api/kobble/factory/try-it?number=${String(number)}`],
          view,
        );
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  const press = () => {
    const [first, ...more] = simulator.ready;
    if (!first) setSetUp(true);
    else if (more.length > 0) setChoosing(true);
    else open(first);
  };
  return (
    <div className="grid justify-items-center gap-2">
      <Button size="pill" variant="outline" busy={busy} onClick={press}>
        <MonitorSmartphone aria-hidden />
        {t("phone.open")}
      </Button>
      {choosing && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-[13px]">{t("phone.which")}</span>
          {simulator.ready.map((platform) => (
            <Button
              key={platform}
              size="pill-sm"
              onClick={() => {
                open(platform);
              }}
            >
              {t(`phone.kind.${platform}`)}
            </Button>
          ))}
        </div>
      )}
      <Progress simulator={simulator} />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      {setUp && (
        <PhoneDialog
          onClose={() => {
            setSetUp(false);
          }}
        />
      )}
    </div>
  );
}

function Progress({ simulator }: Readonly<{ simulator: SimulatorView }>) {
  const t = useTranslation().t;
  const { state, why, detail } = simulator;
  if (state === "idle") return null;
  if (state === "failed")
    return (
      <div role="alert" className="grid gap-1 text-[13px] text-destructive">
        <p>
          {why === "memory"
            ? t("phone.memory")
            : t(`phone.why.${why ?? "other"}`)}
        </p>
        {detail && <p className="font-mono text-xs break-all">{detail}</p>}
      </div>
    );
  return (
    <p role="status" className="flex items-center gap-2 text-[13px]">
      {state !== "open" && (
        <LoaderCircle aria-hidden className="size-4 flex-none animate-spin" />
      )}
      {t(`phone.${state === "open" ? "opened" : state}`)}
    </p>
  );
}
