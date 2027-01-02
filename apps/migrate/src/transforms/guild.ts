import {
  COMMAND_COOLDOWN_TYPES,
  COOLDOWN_SCOPES,
  canonicalTimezone,
  DEFAULT_DAILY_QUESTION_TYPES,
  DEFAULT_LANGUAGE,
  LANGUAGES,
  QUESTION_MODES,
  QUESTION_TYPES,
  type QuestionType,
  REPLAY_TYPES,
} from "@would-you/domain";
import { DEFAULTED_GUILD_FIELDS } from "../constants/legacy.ts";
import type { MongoDocument } from "../types/mongo-document.ts";
import type { Note, Rows, TableName, Transformed } from "../types/rows.ts";
import { createdAt } from "../utils/created-at.ts";
import { lastByKey } from "../utils/last-by-key.ts";
import { questionTypeOf } from "../utils/question-type.ts";
import {
  booleanOf,
  dateOrNull,
  documentOf,
  epochOrNull,
  integerOf,
  isMissing,
  listOf,
  oneOf,
  textOf,
  textOrNull,
} from "../utils/values.ts";

const DEFAULT_TIMEZONE = "America/Chicago";
const DAILY_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const dailyTime = (value: unknown): string => {
  if (value === "24:00") return "00:00";
  return typeof value === "string" && DAILY_TIME.test(value) ? value : "12:00";
};

const dailyTypes = (value: unknown): Array<QuestionType> => {
  const types = [...new Set(listOf(value).flatMap((item) => questionTypeOf(item) ?? []))];
  return types.length === 0 ? [...DEFAULT_DAILY_QUESTION_TYPES] : types;
};

const excludedDays = (value: unknown): Array<number> => [
  ...new Set(
    listOf(value)
      .map((day) => integerOf(day, -1))
      .filter((day) => day >= 0 && day <= 6),
  ),
];

const isSubscribed = ({ premium, premiumExpiration }: MongoDocument): boolean =>
  integerOf(premium, 0) > 0 || dateOrNull(premiumExpiration) !== null;

const guildRow = (guildId: string, document: MongoDocument): Rows["guilds"] => ({
  guildId,
  language: oneOf(document.language, LANGUAGES, DEFAULT_LANGUAGE),
  joinedAt: epochOrNull(document.botJoined, "seconds"),
  lastUsedAt: epochOrNull(document.lastUsageTimestamp, "milliseconds"),
  welcomeEnabled: booleanOf(document.welcome),
  welcomeChannelId: textOrNull(document.welcomeChannel),
  welcomePing: booleanOf(document.welcomePing),
  welcomeType: oneOf(document.welcomeType, QUESTION_MODES, "mixed"),
  welcomeMessage: textOrNull(document.welcomeMessage),
  welcomeEmbedEnabled: booleanOf(document.welcomeEmbed),
  welcomeEmbedTitle: textOrNull(document.welcomeEmbedTitle),
  welcomeEmbedTitleUrl: textOrNull(document.welcomeEmbedTitleURL),
  welcomeEmbedDescription: textOrNull(document.welcomeEmbedDescription),
  welcomeEmbedAuthorName: textOrNull(document.welcomeEmbedAuthorName),
  welcomeEmbedAuthorUrl: textOrNull(document.welcomeEmbedAuthorURL),
  welcomeEmbedThumbnail: textOrNull(document.welcomeEmbedThumbnail),
  welcomeEmbedImage: textOrNull(document.welcomeEmbedImage),
  welcomeEmbedFooterText: textOrNull(document.welcomeEmbedFooterText),
  welcomeEmbedFooterUrl: textOrNull(document.welcomeEmbedFooterURL),
  welcomeEmbedColor: textOrNull(document.welcomeEmbedColor),
  welcomeEmbedTimestamp: booleanOf(document.welcomeEmbedTimestamp),
  welcomeEmbedContent: textOrNull(document.welcomeEmbedContent),
  dailyEnabled: booleanOf(document.dailyMsg),
  dailyChannelId: textOrNull(document.dailyChannel),
  dailyRoleId: textOrNull(document.dailyRole),
  dailyQuestionTypes: dailyTypes(document.dailyQuestionType),
  dailyTimezone: canonicalTimezone(textOf(document.dailyTimezone)) ?? DEFAULT_TIMEZONE,
  dailyTime: dailyTime(document.dailyInterval),
  dailyThread: booleanOf(document.dailyThread),
  dailyAutoPin: booleanOf(document.autoPin),
  dailyExcludedDays: excludedDays(document.excludedDays),
  dailyError: textOrNull(document.dmsError),
  replayEnabled: booleanOf(document.replay, true),
  replayCooldownMs: Math.max(0, integerOf(document.replayCooldown, 30_000)),
  replayBy: oneOf(document.replayBy, COOLDOWN_SCOPES, "Guild"),
  replayType: oneOf(document.replayType, REPLAY_TYPES, "Guild"),
  commandCooldownMs: Math.max(0, integerOf(document.commandCooldown, 3000)),
  commandBy: oneOf(document.commandBy, COOLDOWN_SCOPES, "Guild"),
  commandType:
    document.commandType === "User"
      ? "Guild"
      : oneOf(document.commandType, COMMAND_COOLDOWN_TYPES, "Command"),
  questionMode: oneOf(document.customTypes, QUESTION_MODES, "mixed"),
  messageStyle: booleanOf(document.classicMode) ? "classic" : "embed",
  wyrSplit: booleanOf(document.wyrSplit),
  settingsRoleId: textOrNull(document.customPerm),
  premium: isSubscribed(document),
  premiumPending: booleanOf(document.pending),
  premiumExpiresAt: dateOrNull(document.premiumExpiration),
  premiumUserId: textOrNull(document.premiumUser),
  webhookName: textOrNull(document.webhookName),
  webhookAvatar: textOrNull(document.webhookAvatar),
  createdAt: createdAt(document),
});

const guildNotes = (document: MongoDocument): ReadonlyArray<Note> => {
  const notes: Array<Note> = DEFAULTED_GUILD_FIELDS.filter((field) => isMissing(document[field])).map(
    (field) => ({
      kind: "filled",
      table: "guilds",
      reason: field,
    }),
  );
  const repaired = (field: string, valid: boolean) => {
    if (isMissing(document[field]) || valid) return;
    notes.push({ kind: "repaired", table: "guilds", reason: `${field} ${JSON.stringify(document[field])}` });
  };
  repaired(
    "language",
    LANGUAGES.some((language) => language === document.language),
  );
  repaired("dailyTimezone", canonicalTimezone(textOf(document.dailyTimezone)) === document.dailyTimezone);
  repaired("premium", integerOf(document.premium, 0) > 0 || !isSubscribed(document));
  repaired("dailyInterval", DAILY_TIME.test(String(document.dailyInterval)));
  repaired(
    "commandType",
    COMMAND_COOLDOWN_TYPES.some((type) => type === document.commandType),
  );
  return notes;
};

const uniqueId = (id: string, taken: ReadonlySet<string>): string => {
  if (!taken.has(id)) return id;
  let suffix = 2;
  while (taken.has(`${id}-${suffix}`)) suffix += 1;
  return `${id}-${suffix}`;
};

const customQuestions = (guildId: string, document: MongoDocument) => {
  const rows: Array<Rows["guildQuestions"]> = [];
  const notes: Array<Note> = [];
  const taken = new Set<string>();
  const note = (kind: Note["kind"], reason: string) => notes.push({ kind, table: "guildQuestions", reason });
  for (const item of listOf(document.customMessages).map(documentOf)) {
    const id = textOf(item.id);
    const question = textOf(item.question);
    const type = questionTypeOf(item.type);
    if (id === "" || question === "") {
      note("skipped", "missing id or question");
    } else if (type === null) {
      note("skipped", `type "${String(item.type)}" no longer exists`);
    } else {
      const unique = uniqueId(id, taken);
      taken.add(unique);
      if (unique !== id) note("repaired", "id used twice in the same server");
      if (!QUESTION_TYPES.some((known) => known === item.type))
        note("repaired", `type "${String(item.type)}"`);
      rows.push({ guildId, id: unique, type, question, createdAt: createdAt(document) });
    }
  }
  return { rows, notes };
};

const scores = (guildId: string, source: ReadonlyArray<MongoDocument>) =>
  lastByKey(
    source
      .map((score) => ({ guildId, userId: textOf(score.userID), score: integerOf(score.higherlower, 0) }))
      .filter((score) => score.userId !== "")
      .toSorted((left, right) => left.score - right.score),
    (score) => score.userId,
  );

const replayChannels = (guildId: string, source: ReadonlyArray<MongoDocument>) =>
  lastByKey(
    source
      .map((channel) => ({
        guildId,
        channelId: textOf(channel.id),
        cooldownMs: integerOf(channel.cooldown, 30_000),
        name: textOf(channel.name),
      }))
      .filter((channel) => channel.channelId !== ""),
    (channel) => channel.channelId,
  );

const channelModes = (guildId: string, source: ReadonlyArray<MongoDocument>) =>
  lastByKey(
    source
      .map((channel) => ({
        guildId,
        channelId: textOf(channel.channelId),
        questionMode: oneOf(channel.questionType, QUESTION_MODES, "regular"),
      }))
      .filter((channel) => channel.channelId !== ""),
    (channel) => channel.channelId,
  );

const dropped = (
  table: TableName,
  before: ReadonlyArray<unknown>,
  after: ReadonlyArray<unknown>,
): ReadonlyArray<Note> =>
  Array.from({ length: before.length - after.length }, () => ({
    kind: "skipped",
    table,
    reason: "listed twice or without an id in the same server",
  }));

export const transformGuild = (document: MongoDocument): Transformed => {
  const guildId = textOf(document.guildID);
  if (guildId === "") {
    return { rows: {}, notes: [{ kind: "skipped", table: "guilds", reason: "missing server id" }] };
  }
  const sourceScores = listOf(document.gameScores).map(documentOf);
  const sourceReplayChannels = listOf(document.replayChannels).map(documentOf);
  const sourceModes = listOf(document.channelTypes).map(documentOf);
  const questions = customQuestions(guildId, document);
  const guildScores = scores(guildId, sourceScores);
  const guildReplayChannels = replayChannels(guildId, sourceReplayChannels);
  const guildChannelModes = channelModes(guildId, sourceModes);

  return {
    rows: {
      guilds: [guildRow(guildId, document)],
      guildQuestions: questions.rows,
      guildScores,
      guildReplayChannels,
      guildChannelModes,
    },
    notes: [
      ...guildNotes(document),
      ...questions.notes,
      ...dropped("guildScores", sourceScores, guildScores),
      ...dropped("guildReplayChannels", sourceReplayChannels, guildReplayChannels),
      ...dropped("guildChannelModes", sourceModes, guildChannelModes),
    ],
  };
};
