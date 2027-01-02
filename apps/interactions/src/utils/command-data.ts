import {
  type APIApplicationCommandBasicOption,
  type APIApplicationCommandOptionChoice,
  type APIApplicationCommandSubcommandOption,
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
  type LocalizationMap,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord-api-types/v10";

interface CommandOptions {
  readonly localizations: LocalizationMap;
  readonly everywhere?: boolean;
  readonly needsOthers?: boolean;
  readonly directMessages?: boolean;
  readonly options?: RESTPostAPIChatInputApplicationCommandsJSONBody["options"];
}

export const commandData = (
  name: string,
  description: string,
  {
    directMessages = false,
    everywhere = false,
    localizations,
    needsOthers = false,
    options = [],
  }: CommandOptions,
): RESTPostAPIChatInputApplicationCommandsJSONBody => ({
  type: ApplicationCommandType.ChatInput,
  name,
  description,
  description_localizations: localizations,
  contexts: everywhere
    ? [
        InteractionContextType.Guild,
        ...(needsOthers ? [] : [InteractionContextType.BotDM]),
        InteractionContextType.PrivateChannel,
      ]
    : directMessages
      ? [InteractionContextType.Guild, InteractionContextType.BotDM]
      : [InteractionContextType.Guild],
  integration_types: everywhere
    ? [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall]
    : [ApplicationIntegrationType.GuildInstall],
  options,
});

export const subcommand = (
  name: string,
  description: string,
  options: APIApplicationCommandBasicOption[] = [],
  localizations: LocalizationMap = {},
): APIApplicationCommandSubcommandOption => ({
  type: ApplicationCommandOptionType.Subcommand,
  name,
  description,
  description_localizations: localizations,
  options,
});

export const choiceOption = (
  name: string,
  description: string,
  choices: ReadonlyArray<APIApplicationCommandOptionChoice<string>>,
  required = true,
): APIApplicationCommandBasicOption => ({
  type: ApplicationCommandOptionType.String,
  name,
  description,
  required,
  choices: [...choices],
});

export const textOption = (
  name: string,
  description: string,
  maxLength?: number,
): APIApplicationCommandBasicOption => ({
  type: ApplicationCommandOptionType.String,
  name,
  description,
  required: true,
  ...(maxLength === undefined ? {} : { max_length: maxLength }),
});

export const fileOption = (name: string, description: string): APIApplicationCommandBasicOption => ({
  type: ApplicationCommandOptionType.Attachment,
  name,
  description,
  required: true,
});
