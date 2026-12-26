// The two lists of full screen's bar: what is mocked, and what is shown (the
// card's addresses).

import {
  Check,
  ChevronsUpDown,
  CloudOff,
  Database,
  Eye,
  FlaskConical,
  Save,
} from "lucide-react";
import { DropdownMenu, Popover } from "radix-ui";
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";

import { type Address, AddressIcon } from "./address-icons";

export type Mocks = NonNullable<VersionRun["mocks"]>;

const CONTENT =
  "z-50 max-h-[var(--radix-popper-available-height)] overflow-y-auto rounded-xl bg-card p-1.5 shadow-[0_0_0_1px_var(--border),0_12px_28px_-14px_rgb(20_24_36/0.35)]";

const ICONS = { read: Eye, write: Save, outside: CloudOff };

// What Kobble says of each, before what the mock itself says.
const OWN = {
  read: "explore.full.madeUp",
  write: "explore.full.remembered",
  outside: null,
} as const;

export function MockedMenu({ mocks }: Readonly<{ mocks: Mocks }>) {
  const t = useTranslation().t;
  const count = mocks.list.length + (mocks.whole ? 1 : 0);
  if (count === 0) return null;
  return (
    <Popover.Root>
      <Popover.Trigger className="inline-flex h-7 flex-none items-center gap-1.5 rounded-[7px] border border-dashed border-[#a3aabb] px-2.5 text-xs font-medium whitespace-nowrap text-foreground-2 hover:bg-surface">
        <FlaskConical aria-hidden className="size-3.5" />
        {t("explore.full.mocked", { count })}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          aria-label={t("explore.full.mockedTitle")}
          className={`${CONTENT} grid w-[310px] max-w-[calc(100vw-24px)] gap-3 p-3.5 text-[13px] leading-snug`}
        >
          {!mocks.whole && (
            <p className="text-muted-foreground">{t("explore.full.rest")}</p>
          )}
          {mocks.whole && (
            <Mocked
              icon={<Database aria-hidden className="size-4" />}
              name={t("explore.full.wholeBackend")}
              about={t("explore.full.wholeBackendAbout")}
            />
          )}
          {mocks.list.map((one) => {
            const Icon = ICONS[one.kind];
            const own = OWN[one.kind];
            return (
              <Mocked
                key={one.name}
                icon={<Icon aria-hidden className="size-4" />}
                name={one.name}
                about={[own && t(own), one.notYet].filter(Boolean).join(" ")}
              />
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Mocked({
  icon,
  name,
  about,
}: Readonly<{ icon: ReactNode; name: string; about: string }>) {
  return (
    <div className="flex gap-2.5">
      <span className="grid size-[30px] flex-none place-items-center rounded-[9px] bg-[#eef0f5] text-foreground-2">
        {icon}
      </span>
      <span className="min-w-0 break-words text-muted-foreground">
        <b className="block font-semibold text-foreground">{name}</b>
        {about}
      </span>
    </div>
  );
}

export function ShownMenu({
  addresses,
  opens,
  onPick,
}: Readonly<{
  addresses: readonly Address[];
  opens: string | undefined;
  onPick: (address: Address) => void;
}>) {
  const t = useTranslation().t;
  const now = addresses.find((one) => one.opens === opens) ?? addresses[0];
  if (!now || addresses.length < 2) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        title={t("explore.card.show")}
        aria-label={`${t("explore.card.show")}: ${now.name}`}
        className="inline-flex h-7 max-w-[220px] min-w-0 items-center gap-1.5 rounded-[7px] pr-1.5 pl-[3px] text-xs font-medium hover:bg-hover data-[state=open]:bg-hover"
      >
        <span className="grid size-[22px] flex-none place-items-center rounded-[7px] bg-wash text-wash-foreground">
          <AddressIcon address={now} className="size-3.5" />
        </span>
        {/* Its icon alone where the title and Doodle's line need the room. */}
        <span className="truncate @max-5xl/bar:hidden">{now.name}</span>
        <ChevronsUpDown aria-hidden className="size-3 flex-none" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className={`${CONTENT} w-[260px] max-w-[calc(100vw-24px)]`}
        >
          <DropdownMenu.RadioGroup value={now.name}>
            {addresses.map((one) => (
              <DropdownMenu.RadioItem
                key={one.name}
                value={one.name}
                onSelect={() => {
                  onPick(one);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-[13px] outline-none data-[highlighted]:bg-hover data-[state=checked]:bg-[#f5f7ff]"
              >
                <span className="grid size-[30px] flex-none place-items-center rounded-[9px] bg-[#eef0f5] text-foreground-2">
                  <AddressIcon address={one} className="size-4" />
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <b className="block font-semibold">{one.name}</b>
                  {one.about && (
                    <span className="block text-xs text-muted-foreground">
                      {one.about}
                    </span>
                  )}
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check
                    aria-hidden
                    className="size-4 flex-none text-wash-foreground"
                  />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
