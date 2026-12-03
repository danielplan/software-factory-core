// Test it with a persona, on a prototype's card: the exploration's first
// persona tries it through Testing, thinking out loud; the test shows on
// the card, and Doodle hears what they ran into. Only when Testing is
// installed and the exploration has a persona, while it is explored, and
// not while Tinker is on the prototype.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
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
  return (
    <button
      type="button"
      className="nodrag flex items-center gap-1.5 self-start rounded-md px-1 py-0.5 text-xs text-foreground-2 hover:bg-surface"
      onClick={() => {
        void act("test", { key: prototype });
      }}
    >
      <KoboldHead size={18} hat={tester.hat} color={tester.color} />
      {t("explore.expert.testIt")}
    </button>
  );
}
