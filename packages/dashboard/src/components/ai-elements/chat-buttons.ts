// The buttons of the chat parts (Choices, Confirmation), measured from the
// mockup (decision 0044): 30px high, 13px words, a
// black one for the answer and a quiet one beside it.

const BUTTON =
  "inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-colors [&_svg]:size-4 [&_svg]:stroke-[1.8]";

export const SEND_BUTTON = `${BUTTON} bg-[#0a0a0a] text-white hover:bg-[#262626] disabled:cursor-default disabled:bg-[#d1d5db]`;

export const QUIET_BUTTON = `${BUTTON} text-[#374151] hover:bg-[#f4f4f6] disabled:opacity-60`;
