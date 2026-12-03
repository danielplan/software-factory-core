import {
  Code,
  History,
  Columns3,
  FlaskConical,
  Inbox,
  Laptop,
  Puzzle,
  Tag,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  type SimpleIcon,
  siExpo,
  siGithub,
  siJira,
  siNestjs,
  siReact,
  siSvelte,
  siTypescript,
} from "simple-icons";

import { cn } from "@/lib/utils";

// How an extension, a connection or a kit looks in the Marketplace and wherever it is chosen: its
// logo and its colour, by id; anything else a puzzle piece. A logo in a dark
// colour takes the text's colour, so it shows in both themes.
type Look = { icon: ReactNode; colour: string };

const INK = "var(--foreground)";

const LOOKS: Record<string, Look | undefined> = {
  // Kobble's own extensions: the colour of their page in the sidebar.
  factory: { icon: <Columns3 aria-hidden />, colour: "var(--build)" },
  explorations: {
    icon: <FlaskConical aria-hidden />,
    colour: "var(--explore)",
  },
  signals: { icon: <Inbox aria-hidden />, colour: "var(--understand)" },
  personas: { icon: <Users aria-hidden />, colour: "var(--source-app)" },
  releases: { icon: <Tag aria-hidden />, colour: "#8b5cf6" },
  retrospectives: { icon: <History aria-hidden />, colour: "#0d9488" },
  github: { icon: <Logo icon={siGithub} />, colour: INK },
  jira: { icon: <Logo icon={siJira} />, colour: "#2684ff" },
  local: { icon: <Laptop aria-hidden />, colour: INK },
  "expo-app": { icon: <Logo icon={siExpo} />, colour: INK },
  "react-web-app": { icon: <Logo icon={siReact} />, colour: "#149eca" },
  "sveltekit-app": { icon: <Logo icon={siSvelte} />, colour: "#ff3e00" },
  "typescript-package": {
    icon: <Logo icon={siTypescript} />,
    colour: "#3178c6",
  },
  "nestjs-backend": { icon: <Logo icon={siNestjs} />, colour: "#e0234e" },
  "other-code": { icon: <Code aria-hidden />, colour: "#64748b" },
};

const OTHER: Look = { icon: <Puzzle aria-hidden />, colour: "#8b5cf6" };

export function lookOf(id: string): Look {
  return LOOKS[id] ?? OTHER;
}

// Its logo on a tile tinted with its colour.
export function IconTile({
  id,
  big = false,
}: Readonly<{ id: string; big?: boolean }>) {
  const { icon, colour } = lookOf(id);
  return (
    <span
      aria-hidden
      className={cn(
        "flex flex-none items-center justify-center",
        big
          ? "size-12 rounded-xl [&_svg]:size-6"
          : "size-8 rounded-lg [&_svg]:size-4",
      )}
      style={{
        color: colour,
        background: `color-mix(in oklab, ${colour} 12%, transparent)`,
      }}
    >
      {icon}
    </span>
  );
}

function Logo({ icon }: Readonly<{ icon: SimpleIcon }>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d={icon.path} />
    </svg>
  );
}
