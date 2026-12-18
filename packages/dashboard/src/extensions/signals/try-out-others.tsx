// The other bugs Sieve found while trying a bug out, listed under its result
// as found by Sieve. None is a signal until the team adds it.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { TryOutOther } from "./try-out-other";
import type { ThingActing } from "./use-thing-act";

export function TryOutOthers({
  others,
  acting,
}: Readonly<{
  others: NonNullable<SortGroup["tryOut"]>["others"];
  acting: ThingActing;
}>) {
  const t = useTranslation().t;
  if (others.length === 0) return null;
  return (
    <>
      <h4 className="m-0 mt-1 text-[12px] font-semibold text-label">
        {t("signals.sieve.tryOut.othersTitle")}
      </h4>
      <p className="m-0 text-[12.5px] text-muted-foreground">
        {t("signals.sieve.tryOut.othersAbout")}
      </p>
      <ul className="m-0 grid list-none gap-2 p-0">
        {others.map((other) => (
          <TryOutOther
            key={other.id}
            other={other}
            busy={acting.busy}
            onAdd={() => {
              acting.act("tryout/add", { other: other.id });
            }}
          />
        ))}
      </ul>
    </>
  );
}
