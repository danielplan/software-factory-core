// A bug Sieve saw: the steps to see it again, what happened and what should
// happen, and the pictures it took.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { TryOutFacts } from "./try-out-facts";
import { TryOutPicture } from "./try-out-picture";
import { TryOutSteps } from "./try-out-steps";

type Seen = NonNullable<SortGroup["tryOut"]>;

export function TryOutSeen({
  group,
  tryOut,
}: Readonly<{ group: string; tryOut: Seen }>) {
  const t = useTranslation().t;
  return (
    <>
      <b className="text-[13px] font-semibold">
        {t("signals.sieve.tryOut.seenTitle")}
      </b>
      {tryOut.steps.length > 0 && (
        <>
          <h4 className="m-0 text-[12px] font-semibold text-label">
            {t("signals.sieve.tryOut.steps")}
          </h4>
          <TryOutSteps steps={tryOut.steps} />
        </>
      )}
      <TryOutFacts happened={tryOut.happened} expected={tryOut.expected} />
      {tryOut.pictures.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {tryOut.pictures.map((name, at) => (
            <TryOutPicture
              key={name}
              group={group}
              name={name}
              number={at + 1}
              total={tryOut.pictures.length}
            />
          ))}
        </div>
      )}
    </>
  );
}
