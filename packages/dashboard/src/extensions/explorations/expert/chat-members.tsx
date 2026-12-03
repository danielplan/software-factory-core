// Who is in the exploration's chat, at the top of it: the faces of Doodle,
// Tinker and the Expert with "3 in the chat ▾". The menu says in a line
// what each one does, has the Expert's "jumps in" box (off: it only
// answers when asked, with @Expert) and the team's house rules, which
// the Expert follows before its own rulebook.

import { Popover } from "radix-ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead, type KoboldHat } from "@/components/kobold-face";
import { memberOf } from "@/lib/kobolds";

import { EXPERT } from "./expert-face";
import { HouseRulesList } from "./house-rules";

type Face = { id: string; name: string; hat: KoboldHat; color: string };

function faces(t: (key: "explore.expert.name") => string): Face[] {
  const doodle = memberOf("explorer");
  const tinker = memberOf("maker");
  return [
    { ...doodle, id: "doodle" },
    { ...tinker, id: "tinker" },
    { id: "expert", name: t("explore.expert.name"), ...EXPERT },
  ];
}

export function ChatMembers({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const members = faces(t);
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t("explore.expert.members.label")}
        className="flex flex-none items-center gap-0.5 overflow-hidden rounded-full border border-border bg-card py-0.5 pr-2 pl-1 hover:bg-surface"
      >
        {members.map((one) => (
          <span
            key={one.id}
            className="grid size-[22px] place-items-center overflow-hidden rounded-full"
          >
            <KoboldHead size={22} hat={one.hat} color={one.color} />
          </span>
        ))}
        <span className="ml-1.5 text-[12px] whitespace-nowrap text-muted-foreground">
          {t("explore.expert.members.count", { count: members.length })} ▾
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-50 max-h-[70vh] w-[22rem] overflow-auto rounded-xl border border-border bg-card p-1.5 shadow-card"
        >
          {members.map((one) => (
            <Member key={one.id} face={one} page={page} />
          ))}
          <div className="px-2 pb-2">
            <HouseRulesList rules={page.rules} />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

// One member: its face, its name and what it does; for the Expert, the
// "jumps in" box.
function Member({
  face,
  page,
}: Readonly<{ face: Face; page: ExplorationPage }>) {
  const t = useTranslation().t;
  const about = {
    doodle: t("explore.expert.members.doodle"),
    tinker: t("explore.expert.members.tinker"),
    expert: t("explore.expert.members.expert"),
  }[face.id];
  return (
    <div className="flex items-start gap-2.5 rounded-lg p-2">
      <KoboldHead size={28} hat={face.hat} color={face.color} />
      <div className="grid min-w-0 flex-1">
        <span className="text-[13px] font-semibold">{face.name}</span>
        <span className="text-[12px] leading-snug text-muted-foreground">
          {about}
        </span>
      </div>
      {face.id === "expert" ? (
        <JumpsIn on={page.expert.jumpsIn} />
      ) : (
        <span className="text-[11px] text-muted-foreground">
          {t("explore.expert.members.always")}
        </span>
      )}
    </div>
  );
}

function JumpsIn({ on }: Readonly<{ on: boolean }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <label className="grid justify-items-end gap-0.5 text-[11px] whitespace-nowrap text-muted-foreground">
      <span className="flex items-center gap-1">
        <input
          type="checkbox"
          checked={on}
          className="accent-foreground"
          onChange={(event) => {
            post("/api/kobble/explorations/expert/jumps-in", {
              on: event.target.checked,
            }).then(
              () => {
                setProblem(null);
              },
              (error: unknown) => {
                setProblem(messageOf(error));
              },
            );
          }}
        />
        {t("explore.expert.members.jumpsIn")}
      </span>
      {problem && <span className="text-destructive">{problem}</span>}
    </label>
  );
}
