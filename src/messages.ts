import type {
  APIEmbed,
  APIGuildScheduledEvent,
  RESTPostAPIChannelMessageJSONBody,
} from "discord-api-types/v10";
import type { ReminderConfig } from "./config.js";

const EMBEDS_PER_MESSAGE = 6;
const EMBED_COLOR = 0x5865f2;

function truncate(value: string, maximum: number) {
  return value.length <= maximum
    ? value
    : `${value.slice(0, maximum - 1).trimEnd()}…`;
}

function discordTimestamp(isoDate: string) {
  return Math.floor(Date.parse(isoDate) / 1_000);
}

function eventLocation(event: APIGuildScheduledEvent) {
  if (event.entity_metadata?.location) return event.entity_metadata.location;
  if (event.channel_id) return `<#${event.channel_id}>`;
  return null;
}

function eventEmbed(event: APIGuildScheduledEvent): APIEmbed {
  const start = discordTimestamp(event.scheduled_start_time);
  const location = eventLocation(event);
  const fields: NonNullable<APIEmbed["fields"]> = [
    {
      name: "Date",
      value: `<t:${start}:F>\n<t:${start}:R>`,
      inline: true,
    },
  ];

  if (location) {
    fields.push({ name: "Lieu", value: truncate(location, 200), inline: true });
  }

  if (event.recurrence_rule !== null) {
    fields.push({ name: "Récurrence", value: "Événement récurrent", inline: true });
  }

  const embed: APIEmbed = {
    color: EMBED_COLOR,
    title: truncate(event.name, 150),
    url: `https://discord.com/events/${event.guild_id}/${event.id}`,
    fields,
  };

  if (event.description) embed.description = truncate(event.description, 300);
  if (event.user_count !== undefined) {
    embed.footer = {
      text: `${event.user_count} personne${event.user_count > 1 ? "s" : ""} intéressée${event.user_count > 1 ? "s" : ""}`,
    };
  }

  return embed;
}

function title(config: ReminderConfig, count: number) {
  const days = `${config.horizonDays} jour${config.horizonDays > 1 ? "s" : ""}`;
  const events = `${count} événement${count > 1 ? "s" : ""}`;
  return `📅 **${events} à venir dans les ${days}**`;
}

export function createReminderMessages(
  events: readonly APIGuildScheduledEvent[],
  config: ReminderConfig,
): RESTPostAPIChannelMessageJSONBody[] {
  const roleMention = config.mentionRoleId ? `<@&${config.mentionRoleId}> ` : "";
  const allowedMentions = config.mentionRoleId
    ? { parse: [] as never[], roles: [config.mentionRoleId] }
    : { parse: [] as never[] };

  if (events.length === 0) {
    return [
      {
        content: `${title(config, 0)}\nAucun événement planifié ne correspond aux filtres.`,
        allowed_mentions: allowedMentions,
      },
    ];
  }

  const messages: RESTPostAPIChannelMessageJSONBody[] = [];

  for (let index = 0; index < events.length; index += EMBEDS_PER_MESSAGE) {
    const first = index === 0;
    const batch = events.slice(index, index + EMBEDS_PER_MESSAGE);
    messages.push({
      content: first ? `${roleMention}${title(config, events.length)}` : "📅 **Suite des événements**",
      embeds: batch.map(eventEmbed),
      allowed_mentions: first ? allowedMentions : { parse: [] },
    });
  }

  return messages;
}
