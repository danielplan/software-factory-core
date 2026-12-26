// Full screen's screen size, as a switch of icons; the tablet lies on its
// side so it is not mistaken for the phone.

import {
  Laptop,
  Monitor,
  MoveHorizontal,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { DEVICES, type Screen } from "./full-screen-sizes";
import { IconTip } from "./icon-tip";

const ICONS = {
  fit: MoveHorizontal,
  phone: Smartphone,
  tablet: Tablet,
  laptop: Laptop,
  desktop: Monitor,
};

export function Sizes({
  screens,
  screen,
  onScreen,
}: Readonly<{
  screens: Screen[];
  screen: Screen;
  onScreen: (screen: Screen) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div
      role="group"
      aria-label={t("explore.sizes.label")}
      className="inline-flex flex-none gap-0.5 rounded-[9px] bg-[#f3f4f7] p-0.5 max-sm:hidden"
    >
      {screens.map((one) => {
        const Icon = ICONS[one];
        const words =
          one === "fit"
            ? t("explore.full.fit")
            : t("explore.full.sizeWidth", {
                name: t(`explore.sizes.${one}`),
                width: DEVICES[one].width,
              });
        return (
          <IconTip key={one} words={words}>
            <button
              type="button"
              aria-label={words}
              aria-pressed={one === screen}
              onClick={() => {
                onScreen(one);
              }}
              className="grid h-6 w-7 place-items-center rounded-[7px] text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_rgb(20_24_36/0.12)]"
            >
              <Icon
                aria-hidden
                className={cn(
                  "size-4",
                  one === "tablet" && "scale-110 rotate-90",
                  one === "phone" && "scale-90",
                )}
              />
            </button>
          </IconTip>
        );
      })}
    </div>
  );
}
