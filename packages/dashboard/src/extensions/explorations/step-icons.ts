// The icon for a kind of step a kobold takes (said.tsx), by its tool.

import {
  BookOpen,
  ClipboardList,
  Eye,
  GitBranch,
  Group,
  Hammer,
  ListChecks,
  type LucideIcon,
  MessageCircleQuestion,
  PenLine,
  Pencil,
  SquareTerminal,
  StickyNote,
  Trash2,
  Workflow,
  Wrench,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  read: BookOpen,
  look_at_board: Eye,
  look_at_prototype: Eye,
  point_at: Eye,
  draw: PenLine,
  redraw: PenLine,
  draw_failed: PenLine,
  choice: ListChecks,
  decide: ListChecks,
  pick_way: ListChecks,
  remove: Trash2,
  arrange: GitBranch,
  plan: ClipboardList,
  add_note: StickyNote,
  add_diagram: Workflow,
  add_choice: ListChecks,
  choose_option: ListChecks,
  change_thing: Pencil,
  name_exploration: Pencil,
  remove_thing: Trash2,
  link: GitBranch,
  unlink: GitBranch,
  ask: MessageCircleQuestion,
  write_card: ClipboardList,
  group_things: Group,
  make_prototype: Hammer,
  change_prototype: Hammer,
  another_way: Hammer,
  dig_deeper: Hammer,
  prototype: Hammer,
  edit: Pencil,
  run: SquareTerminal,
};

export function stepIcon(step: string): LucideIcon {
  return ICONS[step] ?? Wrench;
}
