// Prototype: a picker for several projects, under the project's name.
// The projects are made up; ?state=one shows a single project,
// ?state=offline one whose Kobble is not running.
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useState } from "react";

type Project = {
  id: string;
  name: string;
  folder: string;
  signals: number;
  building: number;
  running: boolean;
};

const MADE_UP: Project[] = [
  { id: "shop", name: "Shop", folder: "~/work/shop", signals: 12, building: 2, running: true },
  { id: "portal", name: "Customer portal", folder: "~/work/portal", signals: 4, building: 0, running: true },
  { id: "app", name: "Mobile app", folder: "~/work/mobile-app", signals: 7, building: 1, running: false },
];

function projectsFor(state: string | null): Project[] {
  if (state === "one") return MADE_UP.slice(0, 1);
  if (state === "offline") return MADE_UP.map((p) => ({ ...p, running: p.id === "shop" }));
  return MADE_UP;
}

export function ProjectSwitcher() {
  const state = new URLSearchParams(window.location.search).get("state");
  const projects = projectsFor(state);
  const [current, setCurrent] = useState(projects[0].id);
  const [open, setOpen] = useState(false);
  const now = projects.find((p) => p.id === current) ?? projects[0];
  return (
    <div className="relative mb-3 px-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 rounded-lg border border-sidebar-border bg-white px-2.5 py-2 text-left text-sm"
      >
        <span className="flex-1 truncate font-medium">{now.name}</span>
        <ChevronsUpDown className="size-4 opacity-60" aria-hidden />
      </button>
      {open && (
        <div className="absolute inset-x-1 top-full z-40 mt-1 rounded-lg border border-sidebar-border bg-white p-1 shadow-lg">
          <p className="px-2 py-1 text-xs text-[#7a8096]">
            Projects (made-up)
          </p>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={!p.running}
              onClick={() => {
                setCurrent(p.id);
                setOpen(false);
              }}
              className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-[#f5f7ff] disabled:opacity-60"
            >
              <span
                className="mt-1.5 size-2 flex-none rounded-full"
                style={{ background: p.running ? "#1f9a6e" : "#98a0b0" }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.name}</span>
                <span className="block truncate text-xs text-[#667085]">
                  {p.running
                    ? `${p.signals} signals · ${p.building} building`
                    : "Not running · start it with software-factory"}
                </span>
              </span>
              {p.id === current && <Check className="mt-1 size-4" aria-hidden />}
            </button>
          ))}
          <button
            type="button"
            className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-sidebar-border px-2 py-1.5 text-sm text-[#3156d8] hover:bg-[#f5f7ff]"
          >
            <Plus className="size-4" aria-hidden /> Add a project
          </button>
        </div>
      )}
    </div>
  );
}
