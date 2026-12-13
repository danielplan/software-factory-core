// A prototype while Doodle builds it, before it runs: its page drawing
// itself piece by piece with a light sweeping over it, and Doodle hopping
// at its work. What Doodle does is its own message in the chat. Once it
// runs, the live screen shows instead. Motion only when the computer
// allows it.

import { type CSSProperties, useEffect, useState } from "react";

import { KoboldHead } from "@/components/kobold-face";
import { Face } from "@/components/meet/face";
import { memberOf } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { frameClass, useScreenFrame } from "./screen-kind";

// The pieces of the page, in the order they appear: a computer's page with
// a side column, or a phone's, one column with its tab bar at the bottom.
const PHONE_PIECES = [
  "col-span-12 h-4 w-1/2 bg-blue/60",
  "col-span-12 h-full bg-[#e8edff]",
  "col-span-6 h-full bg-[#ffe9ef]",
  "col-span-6 h-full bg-[#e3f5ee]",
  "col-span-12 h-6 bg-surface-2",
];
const PIECES = [
  "col-span-12 h-4 w-1/3 bg-blue/60",
  "col-span-3 row-span-3 h-full bg-surface-2",
  "col-span-9 h-full bg-[#e8edff]",
  "col-span-4 h-full bg-[#ffe9ef]",
  "col-span-5 h-full bg-[#e3f5ee]",
  "col-span-9 h-4 w-3/4 bg-surface-2",
];

const SPARKS = [
  { x: "-14px", y: "-12px", delay: "0s" },
  { x: "10px", y: "-16px", delay: "0.3s" },
  { x: "16px", y: "-4px", delay: "0.6s" },
];

export function clockOf(since: string | null, now: number): string | null {
  if (!since) return null;
  const seconds = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}

function Page() {
  const frame = useScreenFrame();
  const doodle = memberOf("explorer");
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[#f3f4f7] p-3",
        frameClass(frame),
      )}
      style={frame.shown}
    >
      <div
        className={cn(
          "grid h-full grid-cols-12 gap-1.5 rounded-md bg-card p-2 shadow-[0_1px_4px_rgb(0_0_0/0.08)]",
          frame.phone
            ? "grid-rows-[auto_2fr_1fr_auto]"
            : "grid-rows-[auto_1fr_1fr_auto]",
        )}
      >
        {(frame.phone ? PHONE_PIECES : PIECES).map((piece, at) => (
          <div
            key={piece}
            className={cn("rounded-[4px] motion-safe:animate-assemble", piece)}
            style={{ animationDelay: `${String(at * 0.35)}s` }}
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent motion-safe:animate-sweep" />
      <div className="absolute right-3 bottom-2">
        {/* It stops hopping under the pointer, and the area to click is big. */}
        <div className="group/doodle -m-3 p-3">
          <div className="relative motion-safe:animate-hop motion-safe:group-hover/doodle:animate-none">
            <Face id="explorer" className="-m-2 p-2">
              <KoboldHead size={34} hat={doodle.hat} color={doodle.color} />
            </Face>
            {SPARKS.map((spark) => (
              <span
                key={spark.delay}
                className="pointer-events-none absolute top-1 left-1 size-1.5 rounded-full bg-[#ffc94d] opacity-0 motion-safe:animate-spark"
                style={
                  {
                    "--spark-x": spark.x,
                    "--spark-y": spark.y,
                    animationDelay: spark.delay,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Before it runs: its page drawing itself, with Doodle at work. What
// Doodle does, and for how long, is its own message in the chat.
export function Making() {
  return <Page />;
}
