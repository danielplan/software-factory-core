// The sidebar's links (sidebar.tsx): one row with its tile (a page, or a
// step of setting up), and beside System the product's light or Open.

import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { Light } from "@/api/client";
import { StatusLight } from "@/components/status-light";

import { pagePath, type Page } from "@/lib/routes";
import { cn } from "@/lib/utils";

// Each page with its own colour: its icon on a tint of it.
export type Item = { page: Page; icon: ReactNode; color: string };

// One page in the sidebar: its tile and name, and what it shows beside.
export function PageLink({
  item,
  current,
  onGo,
  quiet = false,
  keepsColor = false,
  children,
}: Readonly<{
  item: Item;
  current: Page;
  onGo?: () => void;
  quiet?: boolean;
  keepsColor?: boolean;
  children?: ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <SidebarLink
      to={pagePath(item.page)}
      label={t(`shell.pages.${item.page}`)}
      color={item.color}
      icon={item.icon}
      current={current === item.page}
      onGo={onGo}
      quiet={quiet}
      keepsColor={keepsColor}
    >
      {children}
    </SidebarLink>
  );
}

// One row of the sidebar, for a page or a step of setting up: its tile and
// name, lit while it is shown, and what it shows beside. A row that cannot
// be opened yet is greyed and leads nowhere.
export function SidebarLink({
  to,
  label,
  color,
  icon,
  current,
  onGo,
  quiet = false,
  disabled = false,
  keepsColor = false,
  children,
}: Readonly<{
  to: string;
  label: string;
  color: string;
  icon: ReactNode;
  current: boolean;
  onGo?: () => void;
  quiet?: boolean;
  disabled?: boolean;
  // A stage's icon keeps its colour while its page is open.
  keepsColor?: boolean;
  children?: ReactNode;
}>) {
  const className = cn(
    "group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-normal hover:bg-sidebar-hover [&_svg]:size-[14px] [&_svg]:flex-none [&_svg]:stroke-[2]",
    quiet
      ? "text-sidebar-muted hover:text-sidebar-strong"
      : "text-sidebar-foreground",
    current &&
      "bg-sidebar-active text-sidebar-active-foreground hover:bg-sidebar-active",
    disabled && "cursor-default opacity-55 hover:bg-transparent",
  );
  const inside = (
    <>
      <Tile color={current && !keepsColor ? OPEN_PAGE_ICON : color}>
        {icon}
      </Tile>
      {label}
      {children}
    </>
  );
  if (disabled)
    return (
      <a aria-disabled className={className}>
        {inside}
      </a>
    );
  return (
    <Link
      to={to}
      onClick={onGo}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      {inside}
    </Link>
  );
}

// Beside System: Open while the product runs, its light otherwise.
export function ProductState({
  product,
}: Readonly<{ product: { light: Light; link: string | null } }>) {
  const t = useTranslation().t;
  if (product.light === "running" && product.link)
    return (
      <span
        role="link"
        tabIndex={0}
        className="ml-auto inline-flex items-center gap-1 rounded-md border border-sidebar-border bg-card px-1.5 py-0.5 text-[11px] text-sidebar-muted hover:text-sidebar-strong [&_svg]:size-3"
        onClick={(event) => {
          event.preventDefault();
          window.open(product.link ?? "", "_blank", "noreferrer");
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          window.open(product.link ?? "", "_blank", "noreferrer");
        }}
      >
        {t("shell.open")} <ExternalLink aria-hidden />
      </span>
    );
  if (product.light === "none" || product.light === "running") return null;
  return (
    <span className="ml-auto flex items-center gap-2 text-xs text-sidebar-muted">
      {t(`shell.lights.${product.light}`)}
      <StatusLight light={product.light} />
    </span>
  );
}

// A page's icon on a soft tint of its colour.
// The open page has the look's strong colour behind it, so its icon takes the
// page's text colour, never its own, which a strong colour can hide.
export const OPEN_PAGE_ICON = "var(--sidebar-active-foreground)";

export function Tile({
  color,
  children,
}: Readonly<{ color: string; children: ReactNode }>) {
  return (
    <span
      className="grid size-[22px] flex-none place-items-center rounded-md"
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)`,
      }}
    >
      {children}
    </span>
  );
}
