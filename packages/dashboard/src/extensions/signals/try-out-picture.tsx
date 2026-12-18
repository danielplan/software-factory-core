// One picture Sieve took while trying a bug out: it opens full size in a
// new tab, and says so in a few words when it cannot be found.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { inProject } from "@/api/project";

import { tryOutPictureSrc } from "./try-out-words";

export function TryOutPicture({
  group,
  name,
  number,
  total,
}: Readonly<{ group: string; name: string; number: number; total: number }>) {
  const t = useTranslation().t;
  const [lost, setLost] = useState(false);
  if (lost)
    return (
      <span className="block rounded-lg bg-ground px-3 py-2 text-xs text-muted-foreground">
        {t("words.pictureMissing")}
      </span>
    );
  const src = inProject(tryOutPictureSrc(group, name));
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block min-w-0">
      <img
        src={src}
        alt={t("signals.sieve.tryOut.pictureAlt", { number, total })}
        loading="lazy"
        onError={() => {
          setLost(true);
        }}
        className="block h-auto max-h-80 w-full rounded-lg border border-line-soft bg-ground object-contain object-top"
      />
    </a>
  );
}
