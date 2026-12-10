// The pictures in a drawing: a storyboard panel's scene, two or three
// pictograms side by side on a soft tint (who, where or with what, what
// happens), and the icon on a timeline point. Kobble's own icons, so a
// drawing reads at a glance before its words.

import {
  Bell,
  CalendarDays,
  ChartColumn,
  CircleCheck,
  Clock,
  CreditCard,
  FileText,
  House,
  Laptop,
  Lock,
  type LucideIcon,
  Mail,
  MessageSquare,
  Package,
  Search,
  ShoppingCart,
  Smartphone,
  Store,
  TriangleAlert,
  Truck,
  User,
  UserRoundCog,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type { Thing } from "./nodes";

type Drawing = Extract<Thing, { kind: "drawing" }>["drawing"];
type Panel = Extract<Drawing, { form: "storyboard" }>["panels"][number];
type SceneIcon = NonNullable<Panel["scene"]>[number];

const ICONS: Record<SceneIcon, LucideIcon> = {
  person: User,
  people: Users,
  staff: UserRoundCog,
  phone: Smartphone,
  laptop: Laptop,
  shop: Store,
  home: House,
  mail: Mail,
  message: MessageSquare,
  bell: Bell,
  clock: Clock,
  calendar: CalendarDays,
  card: CreditCard,
  cart: ShoppingCart,
  box: Package,
  truck: Truck,
  check: CircleCheck,
  warning: TriangleAlert,
  search: Search,
  document: FileText,
  chart: ChartColumn,
  lock: Lock,
};

// What happens is coloured: done green, a problem amber; the rest in ink.
const TONES: Partial<Record<SceneIcon, string>> = {
  check: "text-solved-foreground",
  warning: "text-[#b45309]",
};

export function Scene({ icons }: Readonly<{ icons: Panel["scene"] }>) {
  if (!icons?.length) return null;
  return (
    <span
      aria-hidden
      className="flex h-[60px] items-center justify-center gap-3 rounded-[8px] bg-card"
    >
      {icons.map((icon, at) => {
        const Icon = ICONS[icon];
        return (
          <Icon
            key={at}
            strokeWidth={1.6}
            className={cn(
              at === 0 ? "size-8" : "size-6",
              TONES[icon] ?? (at === 0 ? "text-blue" : "text-label"),
            )}
          />
        );
      })}
    </span>
  );
}

export function PointIcon({
  icon,
  stressed,
}: Readonly<{ icon: SceneIcon | undefined; stressed: boolean }>) {
  const Icon = icon ? ICONS[icon] : null;
  return (
    <span
      className={cn(
        "absolute top-0 -left-[29px] grid size-[22px] place-items-center rounded-full",
        stressed ? "bg-blue text-white" : "bg-wash text-blue",
      )}
    >
      {Icon ? (
        <Icon aria-hidden className="size-3" />
      ) : (
        <span className="size-1.5 rounded-full bg-current" />
      )}
    </span>
  );
}
