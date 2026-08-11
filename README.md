# Discord Event Reminder

Ce bot publie dans un canal la liste des événements Discord planifiés à venir. Chaque rappel est configurable indépendamment avec une expression CRON, un fuseau horaire, une portée en jours et un filtre sur les événements récurrents.

## Prérequis

- Node.js 22 ou une version ultérieure ;
- une application avec un bot créée dans le [Discord Developer Portal](https://discord.com/developers/applications) ;
- le bot doit être membre du serveur et disposer de **Voir le salon**, **Envoyer des messages** et **Intégrer des liens** dans le canal cible ;
- pour voir un événement vocal ou Stage, le bot doit aussi pouvoir voir le canal associé.

Le bot n'utilise pas d'intent privilégié et ne lit aucun message.

## Installation

```sh
corepack enable
pnpm install
cp .env.example .env
cp config.example.json config.json
```

Sous PowerShell, les deux dernières commandes peuvent être remplacées par :

```powershell
Copy-Item .env.example .env
Copy-Item config.example.json config.json
```

Renseignez ensuite le jeton dans `.env`, puis les identifiants du serveur et du canal dans `config.json`. Le mode développeur de Discord permet de copier ces identifiants depuis le menu contextuel du serveur ou du canal.

## Configuration

```json
{
  "reminders": [
    {
      "name": "rappel-hebdomadaire",
      "enabled": true,
      "guildId": "123456789012345678",
      "channelId": "123456789012345678",
      "cron": "0 9 * * 1",
      "timezone": "Europe/Paris",
      "horizonDays": 7,
      "recurringEvents": "include",
      "mentionRoleId": "123456789012345678",
      "postWhenEmpty": false
    }
  ]
}
```

| Option | Rôle |
| --- | --- |
| `cron` | Date d'exécution au format CRON. L'exemple lance le rappel chaque lundi à 09:00. Les formats à 5 ou 6 champs sont acceptés. |
| `timezone` | Fuseau IANA utilisé par le CRON, par exemple `Europe/Paris`. Les dates affichées par Discord restent adaptées au fuseau de chaque lecteur. |
| `horizonDays` | Nombre de jours dans le futur à examiner, de 1 à 365. |
| `recurringEvents` | `include` conserve tous les événements, `exclude` retire les récurrents, `only` ne conserve que les récurrents. |
| `mentionRoleId` | Facultatif. Mentionne ce rôle dans le premier message du rappel. |
| `postWhenEmpty` | Publie ou non un message lorsqu'aucun événement ne correspond. |
| `enabled` | Permet de suspendre un rappel sans le supprimer. |

Il est possible d'ajouter plusieurs objets à `reminders`, par exemple un rappel hebdomadaire à sept jours et un rappel quotidien limité au lendemain.

Le filtre de récurrence utilise directement la règle `recurrence_rule` fournie par Discord. La date retenue est la prochaine occurrence exposée par l'événement planifié ; le bot n'invente pas d'occurrences supplémentaires au-delà de celles renvoyées par Discord.

## Lancement

Test immédiat de tous les rappels actifs :

```sh
pnpm remind
```

Lancement normal du planificateur :

```sh
pnpm start
```

Pendant le développement :

```sh
pnpm dev
```

Vérifications locales :

```sh
pnpm check
```

## Docker

Après avoir créé `.env` et `config.json` :

```sh
docker build -t discord-event-reminder .
docker run --env-file .env -v ./config.json:/app/config.json:ro discord-event-reminder
```

Le processus doit rester actif pour déclencher les CRON. Le jeton ne doit jamais être ajouté au dépôt Git.
