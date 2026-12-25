// The Doodle and Expert buttons in an exploration's bar: each opens the
// agents' panel with the files that one works from.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { useRead } from "@/api/query";
import { agentFileSchema, AgentPanel } from "@/components/agent-panel";
import { KoboldHead, type KoboldHat } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { memberOf } from "@/lib/kobolds";

import { EXPERT } from "./expert/expert-face";

const agentsSchema = z.object({
  doodle: z.array(agentFileSchema),
  expert: z.array(agentFileSchema),
});

const doodle = memberOf("explorer");

export function AgentButtons() {
  const t = useTranslation().t;
  const [open, setOpen] = useState<"doodle" | "expert" | null>(null);
  const { data } = useRead(
    open ? "/api/kobble/explorations/agents" : null,
    agentsSchema,
  );
  const agents: {
    id: "doodle" | "expert";
    name: string;
    about: string;
    hat: KoboldHat;
    color: string;
  }[] = [
    {
      id: "doodle",
      name: doodle.name,
      about: t("explore.agents.doodle"),
      hat: doodle.hat,
      color: doodle.color,
    },
    {
      id: "expert",
      name: t("explore.agents.expertName"),
      about: t("explore.agents.expert"),
      ...EXPERT,
    },
  ];
  return agents.map((one) => (
    <span key={one.id} className="contents">
      <Button
        variant="ring"
        size="pill-sm"
        onClick={() => {
          setOpen(one.id);
        }}
      >
        <KoboldHead size={18} hat={one.hat} color={one.color} />
        {one.name}
      </Button>
      <AgentPanel
        face={<KoboldHead size={32} hat={one.hat} color={one.color} />}
        name={one.name}
        about={one.about}
        files={data?.[one.id] ?? []}
        open={open === one.id}
        onOpenChange={(now) => {
          setOpen(now ? one.id : null);
        }}
      />
    </span>
  ));
}
