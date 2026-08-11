import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import cron from "node-cron";
import { z } from "zod";

const snowflakeSchema = z
  .string()
  .regex(/^\d{17,20}$/, "doit être un identifiant Discord valide");

const reminderSchema = z.object({
  name: z.string().trim().min(1).max(80),
  enabled: z.boolean().default(true),
  guildId: snowflakeSchema,
  channelId: snowflakeSchema,
  cron: z.string().refine((value) => cron.validate(value), {
    message: "expression CRON invalide",
  }),
  timezone: z
    .string()
    .default("UTC")
    .refine(
      (value) => {
        try {
          new Intl.DateTimeFormat("fr-FR", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      },
      { message: "fuseau horaire IANA invalide" },
    ),
  horizonDays: z.number().int().min(1).max(365),
  recurringEvents: z.enum(["include", "exclude", "only"]).default("include"),
  mentionRoleId: snowflakeSchema.optional(),
  postWhenEmpty: z.boolean().default(false),
});

const configSchema = z
  .object({
    reminders: z.array(reminderSchema).min(1),
  })
  .superRefine(({ reminders }, context) => {
    const names = new Set<string>();

    reminders.forEach((reminder, index) => {
      if (names.has(reminder.name)) {
        context.addIssue({
          code: "custom",
          message: "chaque rappel doit avoir un nom unique",
          path: ["reminders", index, "name"],
        });
      }
      names.add(reminder.name);
    });
  });

export type ReminderConfig = z.infer<typeof reminderSchema>;
export type AppConfig = z.infer<typeof configSchema>;

export async function loadConfig(path = process.env.CONFIG_PATH ?? "./config.json") {
  const absolutePath = resolve(path);

  let contents: string;
  try {
    contents = await readFile(absolutePath, "utf8");
  } catch (error) {
    throw new Error(`Impossible de lire la configuration ${absolutePath}`, {
      cause: error,
    });
  }

  let json: unknown;
  try {
    json = JSON.parse(contents);
  } catch (error) {
    throw new Error(`Le fichier ${absolutePath} n'est pas un JSON valide`, {
      cause: error,
    });
  }

  const result = configSchema.safeParse(json);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Configuration invalide dans ${absolutePath} :\n${details}`);
  }

  return result.data;
}
