import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { Message } from "@/components/ui/message";

import { AgentName } from "../agent-name";
import { MemberAvatar } from "../member-avatar";
import { EXPERT } from "./expert-face";

// The Expert's face and name, with what it says under the name.
export function Member({
  anchor,
  children,
}: Readonly<{ anchor?: string; children: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <Message id={anchor} className="w-full max-w-[94%] text-[13px]">
      <MemberAvatar>
        <KoboldHead size={26} hat={EXPERT.hat} color={EXPERT.color} />
      </MemberAvatar>
      <div className="grid min-w-0 flex-1 gap-1">
        <AgentName
          agent="expert"
          className="text-[11px] font-semibold"
          style={{ color: EXPERT.color }}
        >
          {t("expert.name")}
        </AgentName>
        {children}
      </div>
    </Message>
  );
}
