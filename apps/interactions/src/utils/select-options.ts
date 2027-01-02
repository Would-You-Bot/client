import type { Translator } from "@would-you/content";
import { type Guild, MESSAGE_STYLES } from "@would-you/domain";
import { QUESTION_TYPE_CHOICES } from "../constants/questions.ts";
import { WEEKDAYS } from "../constants/weekdays.ts";

export const questionTypeOptions = ({ dailyQuestionTypes }: Guild) =>
  QUESTION_TYPE_CHOICES.map(({ name, value }) => ({
    label: name,
    value,
    default: dailyQuestionTypes.includes(value),
  }));

export const messageStyleOptions = (t: Translator, { messageStyle }: Guild) =>
  MESSAGE_STYLES.map((style) => ({
    label: t(`Settings.components.styles.${style}`),
    description: t(`Settings.components.styles.${style}Desc`),
    value: style,
    default: style === messageStyle,
  }));

export const weekdayOptions = (t: Translator, { dailyExcludedDays }: Guild) =>
  WEEKDAYS.map((day, index) => ({
    label: t(`Settings.select.${day}`),
    value: String(index),
    default: dailyExcludedDays.includes(index),
  }));
