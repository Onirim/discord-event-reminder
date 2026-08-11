import type { ReminderConfig } from "./config.js";
import { DiscordService } from "./discord.js";
import { filterUpcomingEvents } from "./events.js";
import { createReminderMessages } from "./messages.js";

export async function runReminder(
  discord: DiscordService,
  config: ReminderConfig,
  now = new Date(),
) {
  const scheduledEvents = await discord.getScheduledEvents(config.guildId);
  const upcomingEvents = filterUpcomingEvents(scheduledEvents, {
    now,
    horizonDays: config.horizonDays,
    recurringEvents: config.recurringEvents,
  });

  if (upcomingEvents.length === 0 && !config.postWhenEmpty) {
    console.info(`[${config.name}] Aucun événement à publier.`);
    return { eventCount: 0, messageCount: 0 };
  }

  const messages = createReminderMessages(upcomingEvents, config);
  for (const message of messages) {
    await discord.sendMessage(config.channelId, message);
  }

  console.info(
    `[${config.name}] ${upcomingEvents.length} événement(s) publié(s) dans ${messages.length} message(s).`,
  );
  return { eventCount: upcomingEvents.length, messageCount: messages.length };
}
