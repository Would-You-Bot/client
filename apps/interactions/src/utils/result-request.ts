import type { ResultRequest, ResultView } from "../types/result-request.ts";
import { isPageAction, targetPage } from "./paging.ts";

const REFRESH = /^refresh_([^_]+)_(overview|op_one|op_two)_(\d+)$/;
const NAVIGATION = /^nav_([a-z]+)_([^_]+)_(overview|op_one|op_two)_(\d+)$/;
const SELECTION = /^select_([^_]+)$/;
const VOTE_ID = /^[^_]+$/;

const resultView = (value: string | undefined): ResultView =>
  value === "op_one" || value === "op_two" ? value : "overview";

export const parseResultRequest = (argument: string, selected: string | undefined): ResultRequest | null => {
  const selection = SELECTION.exec(argument);
  if (selection?.[1] !== undefined) {
    return { voteId: selection[1], view: resultView(selected), page: 0, opens: false };
  }
  const refresh = REFRESH.exec(argument);
  if (refresh?.[1] !== undefined) {
    return { voteId: refresh[1], view: resultView(refresh[2]), page: Number(refresh[3]), opens: false };
  }
  const navigation = NAVIGATION.exec(argument);
  if (navigation?.[2] !== undefined && isPageAction(navigation[1])) {
    return {
      voteId: navigation[2],
      view: resultView(navigation[3]),
      page: targetPage(navigation[1], Number(navigation[4])),
      opens: false,
    };
  }
  return VOTE_ID.test(argument) ? { voteId: argument, view: "overview", page: 0, opens: true } : null;
};
