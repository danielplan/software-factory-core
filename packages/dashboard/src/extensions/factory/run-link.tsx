// A card's build line in its panel: the team's line its label chose, and
// the way to its run on the line ("How it builds" with the card's path:
// passed, failed, the step it is on now).

import { Workflow } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

function RunLink({ number }: Readonly<{ number: number }>) {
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

export function LineAndRun({
  number,
  line,
  ran,
}: Readonly<{ number: number; line: string | null; ran: boolean }>) {
  const t = useTranslation().t;
  return (
    <>
      {line && (
        <p className="flex items-center gap-2 px-1 text-[13px] text-muted-foreground">
          <Workflow aria-hidden className="size-3.5" />
          {t("factory.panel.line", { line })}
        </p>
      )}
      {ran && <RunLink number={number} />}
    </>
  );
}
