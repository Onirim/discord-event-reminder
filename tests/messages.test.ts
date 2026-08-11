import type { APIGuildScheduledEvent } from "discord-api-types/v10";
import {
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventStatus,
} from "discord-api-types/v10";
import { describe, expect, it } from "vitest";
import type { ReminderConfig } from "../src/config.js";
import { createReminderMessages } from "../src/messages.js";

const config: ReminderConfig = {
  name: "test",
  enabled: true,
  guildId: "123456789012345678",
  channelId: "123456789012345679",
  cron: "0 9 * * 1",
  timezone: "Europe/Paris",
  horizonDays: 7,
  recurringEvents: "include",
  postWhenEmpty: false,
};

function event(index: number): APIGuildScheduledEvent {
  return {
    id: `123456789012345${index.toString().padStart(3, "0")}`,
    guild_id: config.guildId,
    channel_id: "123456789012345680",
    creator_id: null,
    name: `Événement ${index}`,
    description: "Description",
    scheduled_start_time: "2026-08-12T18:00:00.000Z",
    scheduled_end_time: null,
    privacy_level: GuildScheduledEventPrivacyLevel.GuildOnly,
    status: GuildScheduledEventStatus.Scheduled,
    entity_type: GuildScheduledEventEntityType.Voice,
    entity_id: null,
    entity_metadata: null,
    image: null,
    recurrence_rule: null,
    user_count: 2,
  };
}

describe("createReminderMessages", () => {
  it("répartit les embeds dans plusieurs messages Discord", () => {
    const messages = createReminderMessages(
      Array.from({ length: 7 }, (_, index) => event(index)),
      config,
    );

    expect(messages).toHaveLength(2);
    expect(messages[0]?.embeds).toHaveLength(6);
    expect(messages[1]?.embeds).toHaveLength(1);
  });

  it("n'autorise que la mention de rôle configurée", () => {
    const messages = createReminderMessages([event(1)], {
      ...config,
      mentionRoleId: "123456789012345681",
    });

    expect(messages[0]?.content).toContain("<@&123456789012345681>");
    expect(messages[0]?.allowed_mentions).toEqual({
      parse: [],
      roles: ["123456789012345681"],
    });
  });
});
