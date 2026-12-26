// The plan of a new run, as far as it goes on this page: asked of Mimic,
// changed in words, sent off or dropped. Nothing is kept until it is sent.

import { useState } from "react";
import { useNavigate } from "react-router";

import { messageOf, post, type TestPlan } from "@/api/client";
import { planAnswerSchema, startedSchema } from "@/api/schemas/testing";
import { testingPath } from "@/lib/routes";

export type Ask = { question: string; persona: string | null };

type State =
  | { step: "ask"; problem: string | null }
  | { step: "planning" }
  | {
      step: "plan";
      ask: Ask;
      plan: TestPlan;
      // What the team asked to change last.
      said: string | null;
      busy: boolean;
      problem: string | null;
    };

export function usePlan() {
  const go = useNavigate();
  const [state, setState] = useState<State>({ step: "ask", problem: null });
  const ask = (asked: Ask) => {
    setState({ step: "planning" });
    planOf(asked).then(
      (plan) => {
        setState({
          step: "plan",
          ask: asked,
          plan,
          said: null,
          busy: false,
          problem: null,
        });
      },
      (error: unknown) => {
        setState({ step: "ask", problem: messageOf(error) });
      },
    );
  };
  const change = (words: string) => {
    if (state.step !== "plan" || state.busy) return;
    const was = state;
    setState({ ...was, busy: true, problem: null });
    planOf(was.ask, { plan: was.plan, change: words }).then(
      (plan) => {
        setState({ ...was, plan, said: words, problem: null });
      },
      (error: unknown) => {
        setState({ ...was, problem: messageOf(error) });
      },
    );
  };
  const send = () => {
    if (state.step !== "plan" || state.busy) return;
    const was = state;
    setState({ ...was, busy: true, problem: null });
    post<unknown>("/api/kobble/testing", was.plan)
      .then((answer) => startedSchema.parse(answer))
      .then(
        ({ test }) => {
          setState({ step: "ask", problem: null });
          void go(testingPath({ test: test.id }));
        },
        (error: unknown) => {
          setState({ ...was, busy: false, problem: messageOf(error) });
        },
      );
  };
  const cancel = () => {
    setState({ step: "ask", problem: null });
  };
  return { state, ask, change, send, cancel };
}

const planOf = async (
  asked: Ask,
  more: { plan?: TestPlan; change?: string } = {},
): Promise<TestPlan> =>
  planAnswerSchema.parse(
    await post<unknown>("/api/kobble/testing/plan", { ...asked, ...more }),
  ).plan;
