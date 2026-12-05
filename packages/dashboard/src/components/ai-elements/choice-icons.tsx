// The small pictures an answer in a chat may have (ASK_ICONS): one plain
// word each, drawn as its lucide icon.

import {
  Ban,
  Bell,
  CalendarDays,
  ChartLine,
  CircleCheck,
  Clock,
  FileText,
  Fuel,
  Gauge,
  House,
  LayoutGrid,
  Lightbulb,
  List,
  Lock,
  type LucideIcon,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Smartphone,
  Star,
  TriangleAlert,
  Truck,
  User,
  Users,
  Wallet,
} from "lucide-react";

import type { ASK_ICONS } from "../../../../core/src/kobble/conversation.ts";

export type ChoiceIcon = (typeof ASK_ICONS)[number];

const ICONS: Record<ChoiceIcon, LucideIcon> = {
  time: Clock,
  date: CalendarDays,
  money: Wallet,
  person: User,
  people: Users,
  place: MapPin,
  alert: TriangleAlert,
  done: CircleCheck,
  list: List,
  overview: LayoutGrid,
  chart: ChartLine,
  bell: Bell,
  phone: Smartphone,
  search: Search,
  star: Star,
  home: House,
  message: MessageCircle,
  settings: Settings,
  lock: Lock,
  file: FileText,
  fuel: Fuel,
  speed: Gauge,
  truck: Truck,
  cart: ShoppingCart,
  idea: Lightbulb,
  add: Plus,
  none: Ban,
};

export function ChoiceIconOf({ icon }: Readonly<{ icon: ChoiceIcon }>) {
  const Icon = ICONS[icon];
  return <Icon aria-hidden className="size-4" />;
}
