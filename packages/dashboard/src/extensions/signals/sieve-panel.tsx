// The Sieve button's panel: the agents' panel with Sieve's files and, under
// its tools, what came of the last round.

import { useTranslation } from "react-i18next";
import { z } from "zod";

import { useRead } from "@/api/query";
import type { SortingView } from "@/api/schemas/signals";
import { agentFileSchema, AgentPanel } from "@/components/agent-panel";

import { resultOf } from "./result-words";
import { SieveFace } from "./sieve-bits";

const filesSchema = z.object({ files: z.array(agentFileSchema) });

export function SievePanel({
  sorting,
  open,
  onOpenChange,
}: Readonly<{
  sorting: SortingView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>) {
  const t = useTranslation().t;
  const { data } = useRead(
    open ? "/api/kobble/signals/sieve" : null,
    filesSchema,
  );
  return (
    <AgentPanel
      face={<SieveFace />}
      name={t("signals.sieve.name")}
      about={t("signals.sieve.panel.about")}
      files={data?.files ?? []}
      open={open}
      onOpenChange={onOpenChange}
    >
      {sorting.last.length > 0 && (
        <section>
          <h3 className="m-0 mb-1.5 text-[14px] font-semibold">
            {t("signals.sieve.panel.last")}
          </h3>
          <p className="m-0">{resultOf(sorting.last, t)}</p>
        </section>
      )}
    </AgentPanel>
  );
}
