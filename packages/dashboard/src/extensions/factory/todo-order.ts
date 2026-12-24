// To do has one order, the one the builder builds in. A card is dragged in
// the column or put on top (Build next): it moves at once, and goes back when
// saving fails, with why (`problem`). The saves go one after the other, in the
// order they were asked.

import { useCallback, useRef, useState } from "react";

import { messageOf, post } from "../../api/client.ts";
import { queryClient } from "../../api/query.ts";
import type { FactoryView } from "../../api/schemas/factory.ts";
import { type Move, moved } from "./card-order.ts";

// The address the Factory page reads its board at, before what changes it.
export const BOARD_PATH = "/api/kobble/factory?";

export function useTodoOrder(data: FactoryView | null) {
  const [pending, setPending] = useState<Move[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const saving = useRef(Promise.resolve());
  const move = useCallback((number: number, after: number | null) => {
    const asked = { number, after };
    setProblem(null);
    setPending((was) => [...was, asked]);
    saving.current = saving.current.then(async () => {
      try {
        await post("/api/work/order", asked);
      } catch (error) {
        setProblem(messageOf(error));
      }
      await readBoardAgain();
      setPending((was) => was.filter((one) => one !== asked));
    });
  }, []);
  return { view: data && moved(data, pending), move, problem };
}

// The board read again, so what shows next is the order as saved.
async function readBoardAgain(): Promise<void> {
  await queryClient.invalidateQueries({
    predicate: (query) => String(query.queryKey[0]).startsWith(BOARD_PATH),
  });
}
