// A bug Sieve did not see: what it tried, what it would need to know, and
// that the signal stays a bug until the team decides.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

type NotSeen = NonNullable<SortGroup["tryOut"]>;

export function TryOutNotSeen({ tryOut }: Readonly<{ tryOut: NotSeen }>) {
  const t = useTranslation().t;
  return (
    <>
      <b className="text-[13px] font-semibold">
        {t("signals.sieve.tryOut.notSeenTitle")}
      </b>
      {tryOut.tried.length > 0 && (
        <>
          <h4 className="m-0 text-[12px] font-semibold text-label">
            {t("signals.sieve.tryOut.tried")}
          </h4>
          <ul className="m-0 grid list-disc gap-1 pl-5 text-[13px] marker:text-muted-foreground">
            {tryOut.tried.map((one, at) => (
              <li key={`${String(at)}-${one}`} className="min-w-0 break-words">
                {one}
              </li>
            ))}
          </ul>
        </>
      )}
      {tryOut.needs && (
        <p className="m-0 text-[13px] break-words whitespace-pre-line">
          <b className="font-semibold">{t("signals.sieve.tryOut.needs")}: </b>
          {tryOut.needs}
        </p>
      )}
      <p className="m-0 text-[13px] text-muted-foreground">
        {t("signals.sieve.tryOut.staysBug")}
      </p>
    </>
  );
}
