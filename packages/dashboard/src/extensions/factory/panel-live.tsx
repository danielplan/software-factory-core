// The Live tab of a card's panel, there only while an agent works on the card
// and the tab the panel opens on: the stage line (where the card is and what
// that means), then Bolt's face with "Bolt is working on it" over the dark
// step-by-step trace (no box around it), then one row: Pause on the left,
// "See where it is on the line" on the right.

import { Check, Workflow } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useActivity } from "@/api/activity";
import type { CardPanel, FactoryCard } from "@/api/schemas/factory";
import { AgentTrace } from "@/components/agent-trace";
import { cn } from "@/lib/utils";

import { BOLT_NAME, BoltFace } from "./bolt";
import { CardControls } from "./card-controls";
import { StatusSign } from "./status-sign";
import type { Chip } from "./card-chip";
import { signWords } from "./sign-look";

export function Live({
  panel,
  card,
  chip,
  trace,
  onSent,
}: Readonly<{
  panel: CardPanel;
  card: FactoryCard | null;
  // The card's sign, as on the board.
  chip: Chip | null;
  // What the board last read of the agent's steps.
  trace: string[];
  onSent: () => void;
}>) {
  const t = useTranslation().t;
  const steps = useActivity(panel.number)?.steps ?? trace;
  return (
    <div className="grid gap-5">
      {card?.sign && chip && <StageLine sign={card.sign} chip={chip} />}
      <section className="grid gap-3">
        <p className="flex items-center gap-2 text-[13px] font-medium">
          <BoltFace size={26} className="motion-safe:animate-bob" />
          {t("factory.panel.working", { name: BOLT_NAME })}
        </p>
        <AgentTrace steps={steps} live />
      </section>
      <div className="flex items-center justify-between gap-3">
        <CardControls
          panel={panel}
          builtBy={card?.builtBy ?? null}
          onSent={onSent}
        />
        <Link
          to={`/build/flow?card=${String(panel.number)}`}
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-wash-foreground hover:underline"
        >
          <Workflow aria-hidden className="size-3.5" />
          {t("factory.flow.seeRun")}
        </Link>
      </div>
    </div>
  );
}

// The stage line: a dot for each of the builder's sessions on the card (done,
// the one it is in, the ones to come), then what the card is doing in a few
// words and one sentence on what that means.
function StageLine({
  sign,
  chip,
}: Readonly<{ sign: NonNullable<FactoryCard["sign"]>; chip: Chip }>) {
  const t = useTranslation().t;
  const words = signWords(sign, t);
  const of = sign.session?.of ?? 0;
  const at = sign.session?.n ?? 0;
  return (
    <section className="grid gap-2 rounded-xl bg-ground px-3.5 py-3">
      <div className="flex items-center gap-2">
        <StatusSign chip={chip} />
        {of > 0 && (
          <ol
            aria-label={t("factory.panel.sessions", { n: at, of })}
            className="ml-auto flex items-center gap-1.5"
          >
            {Array.from({ length: of }, (_, index) => (
              <li
                key={index}
                className={cn(
                  "grid size-[18px] place-items-center rounded-full text-[10px] font-semibold",
                  index + 1 < at && "bg-blue text-white",
                  index + 1 === at && "bg-blue/15 text-blue ring-1 ring-blue",
                  index + 1 > at && "bg-card text-faint ring-1 ring-border",
                )}
              >
                {index + 1 < at ? (
                  <Check aria-hidden className="size-3" />
                ) : (
                  index + 1
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{words.why}</p>
    </section>
  );
}
