// A phone app's card, tried (try-page.tsx): the code the phone's camera opens
// in Expo Go (on a phone itself, a button), why there is none when there is
// none, this computer's simulator, and the web version one tap away.

import { ExternalLink, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { TryPhone } from "@/api/schemas/factory";
import type { SimulatorView } from "@/api/schemas/phone";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";

import { OnSimulator } from "./try-simulator";
import { webAddress } from "./try-tab";

const WHY = {
  "devices-off": "tryIt.phone.devicesOff",
  "no-network": "tryIt.phone.noNetwork",
  "expo-go": "tryIt.phone.expoGo",
} as const;

export function PhoneTry({
  number,
  phone,
  simulator,
}: Readonly<{
  number: number;
  phone: TryPhone;
  simulator: SimulatorView | undefined;
}>) {
  const t = useTranslation().t;
  return (
    <div className="grid w-full justify-items-center gap-4">
      {"cannot" in phone ? (
        <p role="status">{t(WHY[phone.cannot])}</p>
      ) : (
        <OnThePhone phone={phone} />
      )}
      {simulator && <OnSimulator number={number} simulator={simulator} />}
      <WebVersions screens={phone.screens} />
      <p className="text-[13px] text-muted-foreground">{t("tryIt.until")}</p>
    </div>
  );
}

// One link for one product; several are told apart by their names.
function WebVersions({ screens }: Readonly<{ screens: TryPhone["screens"] }>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {screens.map(({ name, url }) => (
        <Button key={url} asChild size="pill" variant="outline">
          <a
            href={webAddress(url, window.location.hostname)}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink aria-hidden />
            {screens.length === 1
              ? t("tryIt.phone.browser")
              : t("tryIt.phone.browserOf", { name })}
          </a>
        </Button>
      ))}
    </div>
  );
}

function OnThePhone({
  phone,
}: Readonly<{ phone: Extract<TryPhone, { url: string }> }>) {
  const t = useTranslation().t;
  // A finger as the pointer: this is the phone, which cannot scan itself.
  const onPhone = window.matchMedia("(pointer: coarse)").matches;
  return (
    <>
      {onPhone ? (
        <Button asChild size="pill">
          <a href={phone.url}>
            <Smartphone aria-hidden />
            {t("tryIt.phone.open")}
          </a>
        </Button>
      ) : (
        <>
          <p>{t("tryIt.phone.scan")}</p>
          <QrCode qr={phone.qr} label={t("tryIt.phone.code")} />
        </>
      )}
      <details className="text-[13px] text-muted-foreground">
        <summary className="cursor-pointer">{t("tryIt.phone.nothing")}</summary>
        <p className="mt-1">{t("tryIt.phone.nothingHelp")}</p>
      </details>
    </>
  );
}
