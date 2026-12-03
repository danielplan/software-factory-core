// Let a persona try it, on a prototype's card (a clear button with the
// persona's face and name, and a line on what happens): the exploration's
// first persona tries it through Testing, thinking out loud; the test shows on
// the card, and Doodle hears what they ran into. Only when Testing is
// installed and the exploration has a persona, while it is explored, and
// not while Tinker is on the prototype.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { KoboldHead, PersonaFace } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { memberOf } from "@/lib/kobolds";

import { useBoardDo } from "./frame";

export function TestIt({
  page,
  prototype,
}: Readonly<{ page: ExplorationPage; prototype: string }>) {
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const tester = memberOf("tester");
  const making = page.runs.some(
    (one) => one.version === prototype && one.making,
  );
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  if (!open || !page.canTest || making) return null;
  const persona = page.personas[0];
  return (
    <div className="nodrag grid gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="justify-self-start"
        onClick={() => {
          void act("test", { key: prototype });
        }}
      >
        {persona ? (
          <PersonaFace face={persona.face} size={18} />
        ) : (
          <KoboldHead size={18} hat={tester.hat} color={tester.color} />
        )}
        {persona
          ? t("explore.expert.testIt", { name: persona.name })
          : t("explore.expert.testItAnyone")}
      </Button>
      {persona && (
        <p className="text-[11.5px] leading-snug text-muted-foreground">
          {t("explore.expert.testItHint", { name: persona.name })}
        </p>
      )}
    </div>
  );
}
