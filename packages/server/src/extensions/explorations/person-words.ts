import type { Board } from "@software-factory/core";

import type { Act } from "./board-acts.ts";

// What a person did, in words the kobold hears with their next message.
export function personWords(act: Act, board: Board): string {
  const name = (id: string) => {
    const thing = board.things.find((one) => one.id === id);
    return thing ? `${thing.kind} ${id}` : id;
  };
  switch (act.act) {
    case "agree":
      return act.agreed
        ? `agreed to build ${name(act.id)}`
        : `took back building ${name(act.id)}`;
    case "choose":
      return act.option
        ? `chose ${act.option} on ${name(act.id)}`
        : `took back the choice on ${name(act.id)}`;
    case "move":
      return `moved ${name(act.id)}`;
    case "show":
      return `looked at variant ${act.variant} of ${name(act.id)}`;
    case "remove":
      return `removed ${act.id}`;
    case "answer":
      return `answered ${name(act.id)}`;
    default:
      return `changed ${act.act === "change" ? name(act.id) : "the board"}`;
  }
}
