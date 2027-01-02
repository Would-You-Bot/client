import type { Translator } from "@would-you/content";
import type { Guild } from "@would-you/domain";
import { QUESTION_TYPE_CHOICES } from "../constants/questions.ts";
import { WEEKDAYS } from "../constants/weekdays.ts";

export const questionTypeOptions = ({ dailyQuestionTypes }: Guild) =>
  QUESTION_TYPE_CHOICES.map(({ name, value }) => ({
    label: name,
    value,
    default: dailyQuestionTypes.includes(value),
  }));

export const weekdayOptions = (t: Translator, { dailyExcludedDays }: Guild) =>
  WEEKDAYS.map((day, index) => ({
    label: t(`Settings.select.${day}`),
    value: String(index),
    default: dailyExcludedDays.includes(index),
  }));
