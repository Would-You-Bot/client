import { captureException } from "@sentry/node";
import type { Interaction, RepliableInteraction } from "discord.js";
import { Colors, panel, v2 } from "./Components";
import type WouldYou from "./wouldYou";

export interface ErrorReportOptions {
  language?: string;
  context?: string;
  timeout?: boolean;
}

const fallbackText = {
  en_EN: {
    title: "Something went wrong",
    description: "An error occurred while running this action.",
    details: "Error details",
    footer: "Would You • Error logged",
    timeout: "You did not respond in time. Please try again.",
  },
  de_DE: {
    title: "Etwas ist schiefgelaufen",
    description: "Beim Ausführen dieser Aktion ist ein Fehler aufgetreten.",
    details: "Fehlerdetails",
    footer: "Would You • Fehler protokolliert",
    timeout: "Du hast nicht rechtzeitig geantwortet. Bitte versuche es erneut.",
  },
  es_ES: {
    title: "Algo salió mal",
    description: "Ocurrió un error al ejecutar esta acción.",
    details: "Detalles del error",
    footer: "Would You • Error registrado",
    timeout: "No respondiste a tiempo. Inténtalo de nuevo.",
  },
  fr_FR: {
    title: "Une erreur s'est produite",
    description: "Une erreur s'est produite lors de l'exécution de cette action.",
    details: "Détails de l'erreur",
    footer: "Would You • Erreur enregistrée",
    timeout: "Vous n'avez pas répondu à temps. Veuillez réessayer.",
  },
  it_IT: {
    title: "Qualcosa è andato storto",
    description: "Si è verificato un errore durante questa azione.",
    details: "Dettagli dell'errore",
    footer: "Would You • Errore registrato",
    timeout: "Non hai risposto in tempo. Riprova.",
  },
} as const;

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === "string") return new Error(error);
  try {
    return new Error(JSON.stringify(error) ?? String(error));
  } catch {
    return new Error(String(error));
  }
}

function translate(
  client: WouldYou | undefined,
  language: string,
  key: string,
  field: keyof (typeof fallbackText)["en_EN"],
) {
  const fallback =
    (fallbackText as any)[language]?.[field] ?? fallbackText.en_EN[field];
  try {
    const value = client?.translation?.get(language, key);
    if (typeof value === "string" && value !== key && value.length > 0) {
      return value;
    }
  } catch {}
  return fallback;
}

function inferLanguage(interaction: Interaction) {
  const locale =
    (interaction as any).guildLocale ?? (interaction as any).locale ?? "";
  if (String(locale).startsWith("de")) return "de_DE";
  if (String(locale).startsWith("es")) return "es_ES";
  if (String(locale).startsWith("fr")) return "fr_FR";
  if (String(locale).startsWith("it")) return "it_IT";
  return "en_EN";
}

function truncate(value: string, maxLength: number) {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 3)}...`
    : value;
}

export function buildErrorCard(
  client: WouldYou | undefined,
  error: unknown,
  options: ErrorReportOptions = {},
) {
  const language = options.language ?? "en_EN";
  const err = normalizeError(error);
  const rawDetails = err.stack || `${err.name}: ${err.message}`;
  const details = truncate(rawDetails.replace(/```/g, "'''"), 3200);
  const description = [
    translate(
      client,
      language,
      options.timeout ? "Error.timeout" : "Error.description",
      options.timeout ? "timeout" : "description",
    ),
    `**${translate(client, language, "Error.details", "details")}**\n\`\`\`\n${details}\n\`\`\``,
  ].join("\n\n");

  return panel({
    title: translate(client, language, "Error.title", "title"),
    description: truncate(description, 3900),
    color: Colors.danger,
    footer: translate(client, language, "Error.footer", "footer"),
  });
}

async function sendToChannel(interaction: Interaction, payload: any) {
  const channel: any = (interaction as any).channel;
  if (!channel || typeof channel.send !== "function") return;
  await channel
    .send({ ...payload, allowedMentions: { parse: [] } })
    .catch((err: unknown) => {
      captureException(err);
    });
}

export async function reportError(
  client: WouldYou | undefined,
  interaction: Interaction | undefined,
  error: unknown,
  options: ErrorReportOptions = {},
) {
  const err = normalizeError(error);
  try {
    captureException(err);
  } catch {}
  console.error(`[ERROR]${options.context ? ` ${options.context}` : ""}`, err);

  if (!interaction) return;
  const language = options.language ?? inferLanguage(interaction);
  const card = buildErrorCard(client, err, { ...options, language });
  const ephemeralPayload = v2(card, true);
  const visiblePayload = v2(card);
  const target = interaction as RepliableInteraction;

  try {
    if (
      typeof (interaction as any).isRepliable === "function" &&
      !(interaction as any).isRepliable()
    ) {
      await sendToChannel(interaction, visiblePayload);
      return;
    }

    if (target.deferred && !target.replied) {
      try {
        await target.editReply(visiblePayload);
        return;
      } catch (editError) {
        captureException(editError);
      }
    }

    if (target.replied) {
      try {
        await target.followUp(ephemeralPayload);
        return;
      } catch (followUpError) {
        captureException(followUpError);
      }
      await sendToChannel(interaction, visiblePayload);
      return;
    }

    try {
      await target.reply(ephemeralPayload);
      return;
    } catch (replyError) {
      captureException(replyError);
    }

    try {
      await target.followUp(ephemeralPayload);
      return;
    } catch (followUpError) {
      captureException(followUpError);
    }

    await sendToChannel(interaction, visiblePayload);
  } catch (sendError) {
    captureException(sendError);
  }
}
