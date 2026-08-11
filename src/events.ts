import type { APIGuildScheduledEvent } from "discord-api-types/v10";
import { GuildScheduledEventStatus } from "discord-api-types/v10";
import type { ReminderConfig } from "./config.js";

export type RecurringFilter = ReminderConfig["recurringEvents"];

export interface UpcomingEventOptions {
  now: Date;
  horizonDays: number;
  recurringEvents: RecurringFilter;
}

function matchesRecurringFilter(
  event: APIGuildScheduledEvent,
  filter: RecurringFilter,
) {
  const recurring = event.recurrence_rule !== null;

  if (filter === "only") return recurring;
  if (filter === "exclude") return !recurring;
  return true;
}

export function filterUpcomingEvents(
  events: readonly APIGuildScheduledEvent[],
  options: UpcomingEventOptions,
) {
  const start = options.now.getTime();
  const end = start + options.horizonDays * 24 * 60 * 60 * 1_000;

  return events
    .filter((event) => event.status === GuildScheduledEventStatus.Scheduled)
    .filter((event) => matchesRecurringFilter(event, options.recurringEvents))
    .filter((event) => {
      const timestamp = Date.parse(event.scheduled_start_time);
      return Number.isFinite(timestamp) && timestamp >= start && timestamp <= end;
    })
    .toSorted(
      (left, right) =>
        Date.parse(left.scheduled_start_time) -
        Date.parse(right.scheduled_start_time),
    );
}
