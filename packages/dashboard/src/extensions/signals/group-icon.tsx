// The square icon in front of a group, one of a fixed set Sieve picks from,
// each with its own colour, so a group is found at a glance. A group with
// none gets one by its name, the same every time.

import {
  Box,
  CreditCard,
  Flag,
  Hammer,
  LayoutPanelLeft,
  type LucideIcon,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Truck,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { GROUP_ICONS } from "../../../../core/src/kobble/sort-schemas.ts";

type Name = (typeof GROUP_ICONS)[number];

const LOOK: Record<Name, [LucideIcon, string]> = {
  hammer: [Hammer, "bg-[#fdf0dc] text-[#935a08]"],
  shield: [ShieldCheck, "bg-[#e3f5ec] text-[#157a56]"],
  layout: [LayoutPanelLeft, "bg-[#f1ecff] text-[#6340bd]"],
  cart: [ShoppingCart, "bg-[#eaeefb] text-[#3156d8]"],
  truck: [Truck, "bg-[#e2f3f5] text-[#0f7f8c]"],
  card: [CreditCard, "bg-[#fcebec] text-[#b42c33]"],
  people: [Users, "bg-[#fde9f3] text-[#a8326d]"],
  gear: [Settings, "bg-[#eeeef1] text-[#555c6e]"],
  chat: [MessageSquare, "bg-[#fdf3e4] text-[#a06300]"],
  box: [Box, "bg-[#eef4dd] text-[#587317]"],
  search: [Search, "bg-[#e6ecf8] text-[#3a5590]"],
  phone: [Smartphone, "bg-[#ece9fb] text-[#4d3fb0]"],
};

const isName = (name: string | undefined): name is Name =>
  GROUP_ICONS.includes(name as Name);

function nameFor(topic: string, chosen: string | undefined): Name {
  if (isName(chosen)) return chosen;
  let sum = 0;
  for (const one of topic) sum += one.codePointAt(0) ?? 0;
  return GROUP_ICONS[sum % GROUP_ICONS.length] ?? "box";
}

const TILE = "grid size-[30px] flex-none place-items-center rounded-[9px]";

export function GroupIcon({
  topic,
  chosen,
}: Readonly<{ topic: string; chosen: string | undefined }>) {
  const [Glyph, tone] = LOOK[nameFor(topic, chosen)];
  return (
    <span aria-hidden className={cn(TILE, tone)}>
      <Glyph className="size-[17px]" strokeWidth={1.9} />
    </span>
  );
}

export function NextIcon() {
  return (
    <span aria-hidden className={cn(TILE, "bg-blue text-blue-foreground")}>
      <Flag className="size-[17px]" strokeWidth={1.9} />
    </span>
  );
}
