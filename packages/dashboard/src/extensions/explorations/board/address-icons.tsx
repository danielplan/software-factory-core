// The picture an address carries in what is shown, from the small set Doodle
// picks from (core's ADDRESS_ICONS); a neutral one without.

import {
  AppWindow,
  Clock,
  Flame,
  Inbox,
  Layers,
  type LucideIcon,
  Sprout,
  Sun,
  TriangleAlert,
  User,
} from "lucide-react";
import { createElement } from "react";

import type { AppCard } from "../running.ts";

export type Address = NonNullable<AppCard["moments"]>[number];

const ICONS: Record<NonNullable<Address["icon"]>, LucideIcon> = {
  day: Sun,
  first: Sprout,
  busy: Flame,
  empty: Inbox,
  problem: TriangleAlert,
  late: Clock,
  person: User,
  many: Layers,
};

export function AddressIcon({
  address,
  className,
}: Readonly<{ address: Address; className: string }>) {
  const icon = address.icon ? ICONS[address.icon] : AppWindow;
  return createElement(icon, { "aria-hidden": true, className });
}
