// From a card's panel to its run on the build line: "How it builds" with
// the card's path (passed, failed, the step it is on now).

import { Workflow } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

export function RunLink({ number }: Readonly<{ number: number }>) {
  const t = useTranslation().t;
  return (
    <Link
      to={`/build/flow?card=${String(number)}`}
      className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-wash-foreground hover:underline"
    >
      <Workflow aria-hidden className="size-3.5" />
      {t("factory.flow.seeRun")}
    </Link>
  );
}
