// The `kobbleSending` plug, offered by Retrospectives, which has the team's
// switch: whether what is wrong with Kobble itself goes to its board by
// itself. With none offered it does (decision 0027). Used by the Factory.

export type KobbleSendingPlug = {
  byItself: () => boolean;
};
