// The kobold faces: Kobble's own kobold (light blue, with its blue floppy
// cap) and one per persona, each a kobold with a hat and a colour (a
// persona's face comes from its file, or from its id: core's face.ts).
// Drawn in one 44×44 box: long ears, a round head, two eyes with a
// highlight, and the hat on top.

import type { Face, PersonaColor, PersonaHat } from "@/api/client";
import { cn } from "@/lib/utils";

const INK = "#1b2236";

// Background, skin and hat colours of each persona colour.
export const FACE_COLORS: Record<
  PersonaColor,
  { bg: string; skin: string; fg: string }
> = {
  pink: { bg: "#fdeef3", skin: "#f5c4d6", fg: "#b8325f" },
  amber: { bg: "#fdf4e6", skin: "#f0d3a3", fg: "#99560f" },
  blue: { bg: "#eef2ff", skin: "#c6d3ff", fg: "#2948bc" },
  teal: { bg: "#e8f7f2", skin: "#b3e3d3", fg: "#126b56" },
  violet: { bg: "#f3effd", skin: "#d8cbf6", fg: "#5b3bb5" },
  green: { bg: "#eef7e6", skin: "#cbe6ad", fg: "#3f6b12" },
  slate: { bg: "#eef1f5", skin: "#cfd7e2", fg: "#3b4a5e" },
};

function Eye({ x, asleep = false }: Readonly<{ x: number; asleep?: boolean }>) {
  if (asleep)
    return (
      <path
        d={`M${String(x - 2.6)} 28.6 Q${String(x)} 31.6 ${String(x + 2.6)} 28.6`}
        fill="none"
        stroke={INK}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    );
  return (
    <>
      <circle cx={x} cy={29} r={2.5} fill={INK} />
      <circle cx={x + 0.875} cy={28} r={0.95} fill="#fff" />
    </>
  );
}

function Head({
  skin,
  asleep = false,
  eyesClassName,
}: Readonly<{ skin: string; asleep?: boolean; eyesClassName?: string }>) {
  return (
    <>
      <path d="M12 22 Q2.5 21 1 35 Q8.5 34.5 13.5 29.5 Z" fill={skin} />
      <path d="M32 22 Q41.5 21 43 35 Q35.5 34.5 30.5 29.5 Z" fill={skin} />
      <path
        d="M10 28 Q10 17 22 17 Q34 17 34 28 Q34 39 22 39 Q10 39 10 28 Z"
        fill={skin}
      />
      <g className={eyesClassName}>
        <Eye x={17.3} asleep={asleep} />
        <Eye x={26.7} asleep={asleep} />
      </g>
    </>
  );
}

// The reviewers' own: the UI expert's round glasses and pencil, the tech
// expert's hard hat, the product expert's bowler.
export type KoboldHat =
  PersonaHat | "flop" | "courier" | "glasses" | "hardhat" | "bowler";

// Parcel's cap, with its small white label.
function CourierHat({ color }: Readonly<{ color: string }>) {
  return (
    <>
      <path d="M11.5 21 Q11.5 11.5 22 11.5 Q32.5 11.5 32.5 21 Z" fill={color} />
      <path d="M9.5 21 H34.5 Q38 21.5 39 24 H9.5 Z" fill="#5f39b0" />
      <rect x={18.7} y={13.7} width={6.6} height={5.6} rx={1} fill="#fff" />
      <path d="M22 13.7 V19.3" stroke={color} strokeWidth={1.3} />
    </>
  );
}

function Hat({ hat, color }: Readonly<{ hat: KoboldHat; color: string }>) {
  if (hat === "glasses" || hat === "hardhat" || hat === "bowler")
    return <ReviewerHat hat={hat} color={color} />;
  if (hat === "courier") return <CourierHat color={color} />;
  switch (hat) {
    case "phones":
      return (
        <>
          <path
            d="M11.5 29 Q11.5 13 22 13 Q32.5 13 32.5 29"
            fill="none"
            stroke={color}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <rect x={8.5} y={25} width={6} height={9} rx={3} fill={color} />
          <rect x={29.5} y={25} width={6} height={9} rx={3} fill={color} />
        </>
      );
    case "toque":
      return (
        <path
          d="M14 20.5 Q10.5 12 16.5 12.5 Q18 6.5 22 8.5 Q26 6.5 27.5 12.5 Q33.5 12 30 20.5 Z"
          fill="#fff"
          stroke={color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
    case "cap":
      return (
        <path
          d="M11.5 22 Q11.5 12 22 12 Q31.5 12 32.5 21 L39 23 L11.5 23 Z"
          fill={color}
        />
      );
    case "beret":
      return (
        <>
          <ellipse cx={21} cy={18.5} rx={12.5} ry={4.4} fill={color} />
          <circle cx={21} cy={13.4} r={1.7} fill={color} />
        </>
      );
    case "captain":
      return (
        <>
          <path
            d="M11 21 Q11.5 13.5 22 13 Q32.5 13.5 33 21 Z"
            fill="#fff"
            stroke={color}
            strokeWidth={1.4}
          />
          <rect x={11} y={19.5} width={22} height={3.4} rx={1.2} fill={color} />
          <path d="M14 23 Q22 27.5 30 23" fill={color} />
          <circle cx={22} cy={17} r={1.6} fill="#e9a23b" />
        </>
      );
    case "trucker":
      return (
        <>
          <path d="M11.5 22 Q11.5 12 22 12 Q32.5 12 32.5 22 Z" fill="#fff" />
          <path d="M11.5 22 Q11.5 12 18 12.3 L18 22 Z" fill={color} />
          <path d="M26 12.3 Q32.5 13 32.5 22 L26 22 Z" fill={color} />
          <path d="M10 22 L36 22 L40 24.5 L10 24.5 Z" fill={color} />
        </>
      );
    case "flop":
      return (
        <path
          d="M12 21 Q16 9 24 5 Q31 2 35 9 Q36 12 33.5 11.5 Q31.5 7.5 28 10 Q31 15 32 21 Z"
          fill={color}
          stroke={color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
  }
}

function ReviewerHat({
  hat,
  color,
}: Readonly<{ hat: "glasses" | "hardhat" | "bowler"; color: string }>) {
  switch (hat) {
    case "glasses":
      return (
        <>
          <circle
            cx={17.3}
            cy={29}
            r={4.6}
            fill="none"
            stroke={color}
            strokeWidth={1.6}
          />
          <circle
            cx={26.7}
            cy={29}
            r={4.6}
            fill="none"
            stroke={color}
            strokeWidth={1.6}
          />
          <path d="M13 19 Q22 12 31 19 Q22 16.5 13 19Z" fill={color} />
          <rect
            x={29}
            y={9}
            width={3}
            height={11}
            rx={1}
            transform="rotate(25 30 14)"
            fill="#f2c14e"
            stroke={color}
            strokeWidth={0.8}
          />
        </>
      );
    case "hardhat":
      return (
        <>
          <path d="M11 21.5 Q11 11.5 22 11.5 Q33 11.5 33 21.5 Z" fill={color} />
          <rect x={9} y={20.5} width={26} height={3} rx={1.5} fill={color} />
          <rect
            x={20.6}
            y={11.2}
            width={2.8}
            height={10}
            rx={1}
            fill="#fff"
            opacity={0.55}
          />
        </>
      );
    case "bowler":
      return (
        <>
          <path d="M14 20.5 Q14 9.5 22 9.5 Q30 9.5 30 20.5 Z" fill={color} />
          <rect x={9.5} y={19.5} width={25} height={3} rx={1.5} fill={color} />
          <rect
            x={14}
            y={17}
            width={16}
            height={2.2}
            fill="#fff"
            opacity={0.55}
          />
        </>
      );
  }
}

// A persona's kobold on its coloured tile.
export function PersonaFace({
  face,
  size = 36,
  className,
}: Readonly<{ face: Face; size?: number; className?: string }>) {
  const colors = FACE_COLORS[face.color];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      aria-hidden
      className={cn("flex-none overflow-visible", className)}
    >
      <rect width={44} height={44} rx={12} fill={colors.bg} />
      <Head skin={colors.skin} />
      <Hat hat={face.hat} color={colors.fg} />
    </svg>
  );
}

// Kobble's own kobold, with its floppy cap; the other kobolds (lib/kobolds.ts)
// with the hat of their job.
export function KoboldHead({
  size = 28,
  className,
  hat = "flop",
  color = "#3156d8",
  asleep = false,
  fadeHat = false,
  eyesClassName,
}: Readonly<{
  size?: number;
  className?: string;
  hat?: KoboldHat;
  color?: string;
  // Eyes closed: a resting kobold.
  asleep?: boolean;
  // A new hat fades in instead of cutting in (a kobold that changes hats).
  fadeHat?: boolean;
  // How its eyes move: a kobold that blinks.
  eyesClassName?: string;
}>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      aria-hidden
      className={cn("flex-none overflow-visible", className)}
    >
      <Head skin="#c6d3ff" asleep={asleep} eyesClassName={eyesClassName} />
      <g
        key={fadeHat ? hat : "own"}
        className={fadeHat ? "meet-hat" : undefined}
      >
        <Hat hat={hat} color={color} />
      </g>
    </svg>
  );
}
