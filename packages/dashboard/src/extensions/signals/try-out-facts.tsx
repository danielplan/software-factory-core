// What happened and what should happen, as two short labelled lines: the
// ones that are empty are left out.

import { useTranslation } from "react-i18next";

export function TryOutFacts({
  happened,
  expected,
}: Readonly<{ happened: string; expected: string }>) {
  const t = useTranslation().t;
  return (
    <>
      {happened && (
        <p className="m-0 text-[13px] break-words whitespace-pre-line">
          <b className="font-semibold">
            {t("signals.sieve.tryOut.happened")}:{" "}
          </b>
          {happened}
        </p>
      )}
      {expected && (
        <p className="m-0 text-[13px] break-words whitespace-pre-line">
          <b className="font-semibold">
            {t("signals.sieve.tryOut.expected")}:{" "}
          </b>
          {expected}
        </p>
      )}
    </>
  );
}
