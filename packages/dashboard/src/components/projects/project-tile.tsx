// A project's colour tile: its first letter on the colour Kobble gave it
// when it joined the list.

import { cn } from "@/lib/utils";

// The colours the list hands out (core/src/projects/projects.ts), soft
// enough for white letters.
const COLORS: Record<string, string> = {
  indigo: "#6366f1",
  emerald: "#10b981",
  amber: "#d98a0b",
  rose: "#e0527a",
  sky: "#0ea5e9",
  violet: "#8b5cf6",
  teal: "#14a89a",
  orange: "#ea6a1f",
};

export function ProjectTile({
  name,
  color,
  size = 28,
  className,
}: Readonly<{
  name: string;
  color: string;
  size?: number;
  className?: string;
}>) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid flex-none place-items-center rounded-lg font-semibold text-white",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.46),
        backgroundColor: COLORS[color] ?? COLORS.indigo,
      }}
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
