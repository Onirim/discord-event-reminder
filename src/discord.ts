import { REST } from "@discordjs/rest";
import type {
  APIGuildScheduledEvent,
  RESTGetAPIGuildScheduledEventsResult,
  RESTPostAPIChannelMessageJSONBody,
} from "discord-api-types/v10";
import { Routes } from "discord-api-types/v10";

export class DiscordService {
  readonly #rest: REST;

  constructor(token: string) {
    this.#rest = new REST({ version: "10" }).setToken(token);
  }

  async getScheduledEvents(guildId: string) {
    const query = new URLSearchParams({ with_user_count: "true" });
    const response = (await this.#rest.get(
      Routes.guildScheduledEvents(guildId),
      { query },
    )) as RESTGetAPIGuildScheduledEventsResult;

    return response as APIGuildScheduledEvent[];
  }

  async sendMessage(
    channelId: string,
    message: RESTPostAPIChannelMessageJSONBody,
  ) {
    await this.#rest.post(Routes.channelMessages(channelId), { body: message });
  }
}
