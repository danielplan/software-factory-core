// What a card in Review was not seen to do, above its pull request: each
// thing in the product's words, why in a few words, and how to try it
// yourself. Merge asks first while there is any (pull-request.tsx).

import { useTranslation } from "react-i18next";

import type { CardPanel } from "@/api/schemas/factory";

export function NotSeenList({ panel }: Readonly<{ panel: CardPanel }>) {
  const t = useTranslation().t;
  if (panel.notSeen.length === 0) return null;
  return (
    <section
      aria-label={t("factory.proof.notSeenTitle")}
      className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] p-4"
    >
      <div className="grid gap-0.5">
        <h3 className="font-semibold">{t("factory.proof.notSeenTitle")}</h3>
        <p className="text-[13px] text-muted-foreground">
          {t("factory.proof.notSeenIntro")}
        </p>
      </div>
      <ul className="grid gap-3">
        {panel.notSeen.map((one, at) => (
          <li
            key={`${String(at)}-${one.what}`}
            className="grid gap-1 text-[13px] break-words"
          >
            <p className="font-medium">{one.what}</p>
            {one.why && <p className="text-muted-foreground">{one.why}</p>}
            {one.tryIt && (
              <p>
                <span className="font-medium">
                  {t("factory.proof.tryIt")}:{" "}
                </span>
                {one.tryIt}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
