import type { APIGuildScheduledEvent } from "discord-api-types/v10";
import {
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventStatus,
} from "discord-api-types/v10";
import { describe, expect, it } from "vitest";
import { filterUpcomingEvents } from "../src/events.js";

function event(
  id: string,
  start: string,
  recurring = false,
  status = GuildScheduledEventStatus.Scheduled,
): APIGuildScheduledEvent {
  return {
    id,
    guild_id: "123456789012345678",
    channel_id: "123456789012345679",
    creator_id: null,
    name: `Événement ${id}`,
    description: null,
    scheduled_start_time: start,
    scheduled_end_time: null,
    privacy_level: GuildScheduledEventPrivacyLevel.GuildOnly,
    status,
    entity_type: GuildScheduledEventEntityType.Voice,
    entity_id: null,
    entity_metadata: null,
    image: null,
    recurrence_rule: recurring
      ? {
          start,
          end: null,
          frequency: 2,
          interval: 1,
          by_weekday: [0],
          by_n_weekday: null,
          by_month: null,
          by_month_day: null,
          by_year_day: null,
          count: null,
        }
      : null,
  };
}

const now = new Date("2026-08-11T10:00:00.000Z");

describe("filterUpcomingEvents", () => {
  it("garde les événements planifiés dans la fenêtre et les trie", () => {
    const result = filterUpcomingEvents(
      [
        event("3", "2026-08-20T10:00:01.000Z"),
        event("2", "2026-08-13T10:00:00.000Z"),
        event("1", "2026-08-12T10:00:00.000Z"),
        event("4", "2026-08-13T09:00:00.000Z", false, GuildScheduledEventStatus.Active),
      ],
      { now, horizonDays: 7, recurringEvents: "include" },
    );

    expect(result.map(({ id }) => id)).toEqual(["1", "2"]);
  });

  it("peut exclure les événements récurrents", () => {
    const result = filterUpcomingEvents(
      [
        event("simple", "2026-08-12T10:00:00.000Z"),
        event("recurrent", "2026-08-12T11:00:00.000Z", true),
      ],
      { now, horizonDays: 7, recurringEvents: "exclude" },
    );

    expect(result.map(({ id }) => id)).toEqual(["simple"]);
  });

  it("peut ne garder que les événements récurrents", () => {
    const result = filterUpcomingEvents(
      [
        event("simple", "2026-08-12T10:00:00.000Z"),
        event("recurrent", "2026-08-12T11:00:00.000Z", true),
      ],
      { now, horizonDays: 7, recurringEvents: "only" },
    );

    expect(result.map(({ id }) => id)).toEqual(["recurrent"]);
  });
});
