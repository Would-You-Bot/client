import path from "node:path";
import { type UpdateWriteOpResult } from "mongoose";
import type { IGuildModel } from "../Models/guildModel";
import shuffle from "../shuffle";
import {
  dareModel,
  nhieModel,
  topicModel,
  truthModel,
  wwydModel,
  wyrModel,
} from "../Models/questionModel";
import { usedQuestionModel } from "../Models/usedModel";

interface LanguageMapInterface {
  [key: string]: string;
}

const languageMap: LanguageMapInterface = {
  en_EN: "en_EN",
  es_ES: "es",
  de_DE: "de",
  fr_FR: "fr",
  it_IT: "it",
};

export interface QuestionResult {
  id: string;
  question: string;
}

type Quest =
  | "truthQuestions"
  | "dareQuestions"
  | "wwydQuestions"
  | "nhieQuestions"
  | "wyrQuestions"
  | "topicQuestions";

const validTypes = [
  "wouldyourather",
  "customwouldyourather",
  "neverhaveiever",
  "customneverhaveiever",
  "truth",
  "customtruth",
  "dare",
  "customdare",
  "whatwouldyoudo",
  "customwhatwouldyoudo",
  "topic",
  "customtopic",
];

interface IUsedQuestions {
  wyrQuestions: string[];
  customWyrQuestions: string[];
  nhieQuestions: string[];
  customNhieQuestions: string[];
  truthQuestions: string[];
  customTruthQuestions: string[];
  dareQuestions: string[];
  customDareQuestions: string[];
  wwydQuestions: string[];
  customWwydQuestions: string[];
  topicQuestions: string[];
  customTopicQuestions: string[];
}

const typeCheck: { [key: string]: keyof IUsedQuestions } = {
  wouldyourather: "wyrQuestions",
  customwouldyourather: "customWyrQuestions",
  neverhaveiever: "nhieQuestions",
  customneverhaveiever: "customNhieQuestions",
  truth: "truthQuestions",
  customtruth: "customTruthQuestions",
  dare: "dareQuestions",
  customdare: "customDareQuestions",
  whatwouldyoudo: "wwydQuestions",
  customwhatwouldyoudo: "customWwydQuestions",
  topic: "topicQuestions",
  customtopic: "customTopicQuestions",
};

function getPath(file: string) {
  const fullPath = path.join(__dirname, "..", "..", "data", file);
  return fullPath;
}

let higherLowerData: any[] | null = null;

export async function getHigherLower(): Promise<any[]> {
  if (!higherLowerData) {
    const value = await import(getPath("hl-en_EN.json"));
    higherLowerData = value.data;
  }
  return higherLowerData!;
}

export async function getRandomTod(
  channel: string,
  guildDb: IGuildModel,
  language: string,
  premium: boolean,
  enabled = true,
): Promise<QuestionResult> {
  const type = Math.random() < 0.5 ? "truth" : "dare";
  return getQuestionsByType(
    channel,
    type,
    guildDb,
    language,
    premium,
    enabled,
  );
}

export async function getQuestionsByType(
  channel: string | undefined,
  type: string,
  guildDb: IGuildModel,
  language: string,
  premium: boolean,
  enabled = true,
): Promise<QuestionResult> {
  if (!validTypes.includes(type)) {
    return Promise.reject("Invalid type");
  }

  const normalizedLanguage = languageMap[language] || "en_EN";
  const models: { [key: string]: any } = {
    wouldyourather: wyrModel,
    neverhaveiever: nhieModel,
    truth: truthModel,
    dare: dareModel,
    whatwouldyoudo: wwydModel,
    topic: topicModel,
  };

  const selectedModel = models[type.toLowerCase()];
  let result: QuestionResult = { id: "", question: "" };

  interface QuestionData {
    id: string;
    question: string;
    translations?: { [key: string]: string };
    type?: string;
  }

  if (guildDb != null) {
    const customType = type === "whatwouldyoudo" ? "wwyd" : type;
    const customMessages = guildDb.customMessages.filter(
      (message) => message.type === customType,
    );
    const customTypes =
      guildDb.customTypes !== "regular" && customMessages.length === 0
        ? "regular"
        : guildDb.customTypes;

    let usedQuestions: any[] = [];
    if (premium && enabled) {
      usedQuestions = await usedQuestionModel
        .find({ guildID: guildDb.guildID })
        .lean();

      if (!usedQuestions[0]) {
        const created = await usedQuestionModel.create({
          guildID: guildDb.guildID,
          customTruthQuestions: [],
          truthQuestions: [],
          customDareQuestions: [],
          dareQuestions: [],
          customNhieQuestions: [],
          nhieQuestions: [],
          wwydQuestions: [],
          customWwydQuestions: [],
          wyrQuestions: [],
          customWyrQuestions: [],
          topicQuestions: [],
          customTopicQuestions: [],
        });
        usedQuestions = [created.toObject()];
      }
    }

    if (customMessages.length > 0) {
      const usedKey = typeCheck[`custom${type}`];
      const usedIds = new Set<string>(
        premium && enabled ? usedQuestions[0]?.[usedKey] || [] : [],
      );
      let available = customMessages.filter(
        (message) => !usedIds.has(message.id),
      );

      if (premium && enabled && available.length === 0) {
        await reset(type as Quest, "custom", guildDb.guildID, "custom");
        available = customMessages;
      }

      if (!available.length) {
        return Promise.reject("Error getting custom question");
      }

      const picked = available[Math.floor(Math.random() * available.length)];

      if (premium && enabled) {
        await usedQuestionModel.updateOne(
          { guildID: guildDb.guildID },
          { $push: { [usedKey]: picked.id } },
        );
      }

      return {
        id: picked.id,
        question: picked.question,
      };
    }

    const usedRegular =
      premium && enabled ? usedQuestions[0]?.[typeCheck[type]] || [] : [];
    let questionDatabase = await selectedModel.aggregate(
      usedRegular.length > 0
        ? [
            { $match: { id: { $nin: usedRegular } } },
            { $sample: { size: 1 } },
          ]
        : [{ $sample: { size: 1 } }],
    );

    if (!questionDatabase[0]?.id && premium && enabled) {
      await reset(type as Quest, "regular", guildDb.guildID, "db");
      questionDatabase = await selectedModel.aggregate([
        { $sample: { size: 1 } },
      ]);
    }

    if (!questionDatabase[0]) {
      return Promise.reject("No questions available");
    }

    const dbQuestion = questionDatabase[0] as QuestionData;

    if (premium && enabled) {
      await usedQuestionModel.updateOne(
        { guildID: guildDb.guildID },
        { $push: { [typeCheck[type]]: dbQuestion.id } },
      );
    }

    let types =
      guildDb.channelTypes.find((e) => e.channelId === channel)?.questionType ||
      customTypes;

    if (guildDb.welcome && guildDb.welcomeChannel === channel) {
      types = guildDb.welcomeType;
    }

    switch (types) {
      case "regular":
        result = {
          id: dbQuestion.id,
          question:
            normalizedLanguage === "en_EN"
              ? dbQuestion.question
              : dbQuestion.translations?.[normalizedLanguage] ||
                dbQuestion.question,
        };
        break;
      case "mixed": {
        const availableQuestions = questionDatabase.map(
          (q: any) => ({ ...q }) as QuestionData,
        );
        const mixedQuestions = shuffle(availableQuestions);
        const question = mixedQuestions[0] as QuestionData;

        if (!question) {
          return Promise.reject("No questions available");
        }

        result = {
          id: question.id,
          question:
            normalizedLanguage === "en_EN"
              ? question.question
              : question.translations?.[normalizedLanguage] ||
                question.question,
        };
        break;
      }
      case "custom":
        result = {
          id: dbQuestion.id,
          question:
            normalizedLanguage === "en_EN"
              ? dbQuestion.question
              : dbQuestion.translations?.[normalizedLanguage] ||
                dbQuestion.question,
        };
        break;
    }
  } else {
    const questionDatabase = await selectedModel.aggregate([
      { $sample: { size: 1 } },
    ]);

    if (!questionDatabase[0]) {
      return Promise.reject("No questions available");
    }

    result = {
      id: questionDatabase[0].id,
      question:
        normalizedLanguage === "en_EN"
          ? questionDatabase[0].question
          : questionDatabase[0].translations?.[normalizedLanguage] ||
            questionDatabase[0].question,
    };
  }

  return result as QuestionResult;
}

export async function reset(
  type: Quest,
  customType: string,
  guildID: string,
  resetType: string,
): Promise<UpdateWriteOpResult> {
  let selectedModel: string;
  if (customType === "custom") {
    selectedModel = typeCheck[`custom${type}`];
  } else if (customType === "mixed") {
    if (resetType === "custom") selectedModel = typeCheck[`custom${type}`];
    else selectedModel = typeCheck[type];
  } else {
    selectedModel = type;
  }

  return await usedQuestionModel.updateOne(
    { guildID },
    {
      $set: {
        [selectedModel]: [],
      },
    },
  );
}
