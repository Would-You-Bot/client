import "server-only";
import questions from "@would-you/content/data/questions.json";
import { DAILY_QUESTION_ID, MAX_PREVIEW_LENGTH, PREVIEW_QUESTIONS } from "@/constants/discord-preview";
import type { PreviewQuestion, VoteGame } from "@/types/discord-preview";
import { pickRandom } from "@/utils/pick-random";

const toPreview = ({ id, question }: PreviewQuestion): PreviewQuestion => ({ id, question });

export const previewQuestions = (game: VoteGame): ReadonlyArray<PreviewQuestion> =>
  pickRandom(
    questions.filter(({ question, type }) => type === game && question.length <= MAX_PREVIEW_LENGTH),
    PREVIEW_QUESTIONS,
  ).map(toPreview);

export const dailyQuestion = (): PreviewQuestion => {
  const found = questions.find(({ id }) => id === DAILY_QUESTION_ID) ?? questions[0];
  return toPreview(found);
};
