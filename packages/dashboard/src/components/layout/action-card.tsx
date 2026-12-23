// What Sprocket did, as a small card under its answer (the persona card's
// look): an icon, what happened, a few words about it, and Open, which goes
// to the signal or the card itself. A signal made and a card paused have
// one; other things Sprocket does stay words. No Undo.

import { ArrowRight, CirclePause, Flag } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import type { Did } from "@/lib/persona-proposal";
import { cardPath, signalPath } from "@/lib/routes";

// Signals keep their number in an id (S-0212): the card says #212.
const numberOfSignal = (id: string) => Number(id.replace(/^\D+/, "")) || id;

export function ActionCard({ did }: Readonly<{ did: Did }>) {
  const t = useTranslation().t;
  const signal = did.kind === "signal";
  const Icon = signal ? Flag : CirclePause;
  return (
    <figure className="flex w-full items-center gap-2.5 rounded-2xl border border-border-soft bg-background px-3 py-2.5 shadow-card motion-safe:animate-rise">
      <span className="flex size-7 flex-none items-center justify-center rounded-lg bg-blue/10 text-blue [&_svg]:size-4">
        <Icon aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-[12.5px]">
        <p className="font-medium">
          {signal
            ? t("support.did.signal", { number: numberOfSignal(did.id) })
            : t("support.did.paused", { number: did.number })}
        </p>
        {did.detail && (
          <p className="truncate text-muted-foreground">{did.detail}</p>
        )}
      </div>
      <Button size="pill-sm" variant="outline" asChild>
        <Link to={signal ? signalPath(did.id) : cardPath(did.number)}>
          <ArrowRight aria-hidden className="size-3.5" />
          {t("support.did.open")}
        </Link>
      </Button>
    </figure>
  );
}
