import "dotenv/config";
import cron, { type ScheduledTask } from "node-cron";
import { loadConfig, type ReminderConfig } from "./config.js";
import { DiscordService } from "./discord.js";
import { runReminder } from "./reminder.js";

async function main() {
  const token = process.env.DISCORD_TOKEN?.trim();
  if (!token) {
    throw new Error("La variable d'environnement DISCORD_TOKEN est obligatoire.");
  }

  const config = await loadConfig();
  const enabledReminders = config.reminders.filter((reminder) => reminder.enabled);
  if (enabledReminders.length === 0) {
    throw new Error("Aucun rappel n'est activé dans la configuration.");
  }

  const discord = new DiscordService(token);
  const running = new Set<string>();

  const execute = async (reminder: ReminderConfig) => {
    if (running.has(reminder.name)) {
      console.warn(`[${reminder.name}] Exécution ignorée : le rappel précédent est encore en cours.`);
      return;
    }

    running.add(reminder.name);
    try {
      await runReminder(discord, reminder);
    } catch (error) {
      console.error(`[${reminder.name}] Échec du rappel :`, error);
    } finally {
      running.delete(reminder.name);
    }
  };

  if (process.argv.includes("--run-once")) {
    const results = await Promise.allSettled(
      enabledReminders.map((reminder) => runReminder(discord, reminder)),
    );
    if (results.some((result) => result.status === "rejected")) {
      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(`[${enabledReminders[index]?.name}] Échec du rappel :`, result.reason);
        }
      });
      process.exitCode = 1;
    }
    return;
  }

  const tasks: ScheduledTask[] = enabledReminders.map((reminder) => {
    const task = cron.schedule(
      reminder.cron,
      () => {
        void execute(reminder);
      },
      { timezone: reminder.timezone, name: reminder.name },
    );
    console.info(
      `[${reminder.name}] Planifié avec « ${reminder.cron} » (${reminder.timezone}), horizon ${reminder.horizonDays} jour(s).`,
    );
    return task;
  });

  const shutdown = () => {
    console.info("Arrêt du planificateur…");
    tasks.forEach((task) => task.stop());
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

main().catch((error: unknown) => {
  console.error("Impossible de démarrer le bot :", error);
  process.exitCode = 1;
});
