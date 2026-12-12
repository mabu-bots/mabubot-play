// Composition root: config -> store -> client -> handlers. No business
// logic lives here.
import { Client, EmbedBuilder, GatewayIntentBits, Partials } from "discord.js";
import { ConfigError, loadConfig } from "./config/env.js";
import { createLogger } from "./platform/logger.js";
import { PlayStore } from "./platform/store.js";
import { handleChatInputCommand } from "./discord/commands.js";
import { registerEvents } from "./discord/events.js";
import {
  EMBED_COLOR_ERROR,
  EMBED_FOOTER,
  configureEmbedFooter,
} from "./discord/embeds.js";
import { logCommandExec } from "./domain/exec-log.js";
import { attachReadyWatchdog } from "./discord/watchdog.js";
import {
  startPresenceCycle,
  stopPresenceCycle,
} from "./discord/presence-cycle.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exit(1);
}
const log = createLogger(config.logLevel, "mabubot-play");
for (const warning of config.warnings) log.warn(warning);
configureEmbedFooter(config.embedFooter);
if (!config.privilegedIntentsEnabled)
  log.warn(
    "ENABLE_PRIVILEGED_INTENTS is not set: GuildMembers/MessageContent " +
      "intents are OFF, so message XP will not be awarded. Set " +
      "ENABLE_PRIVILEGED_INTENTS=true (and enable the intents in the " +
      "Developer Portal) for full functionality.",
  );

const store = new PlayStore(config.dataDir, {
  backupRetention: config.dbBackupRetention,
  logger: log,
});

const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages];
if (config.privilegedIntentsEnabled) {
  intents.push(
    GatewayIntentBits.GuildMembers, // privileged: level-reward role grants
    GatewayIntentBits.MessageContent, // privileged: message XP
  );
}
const client = new Client({
  intents,
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.GuildMember,
    Partials.User,
  ],
});

const stopWatchdog = attachReadyWatchdog(client);

client.on("error", (error) => log.error("client error:", error));
client.on("shardError", (error, shardId) =>
  log.error(`shard ${shardId} error:`, error),
);
process.on("unhandledRejection", (reason) =>
  log.error("unhandled rejection:", reason),
);
process.on("uncaughtException", (error) =>
  log.error("uncaught exception:", error),
);

client.once("ready", () => {
  log.info(`Logged in as ${client.user?.tag}`);
  startPresenceCycle(client);
  // Commands are registered only by `npm run sync:commands` (overwrite
  // sync); syncing on startup would resurrect deleted commands.
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const execLog = {
    commandName: interaction.commandName,
    route: "slash" as const,
    guildId: interaction.guildId,
    channelId: interaction.channelId,
    userId: interaction.user.id,
  };
  try {
    await handleChatInputCommand(interaction, client, store);
    logCommandExec(execLog);
  } catch (error) {
    logCommandExec({ ...execLog, error });
    log.error("interaction failed", error);
    const embed = new EmbedBuilder()
      .setTitle("⚠️ 処理に失敗しました")
      .setDescription("処理に失敗しました。")
      .setColor(EMBED_COLOR_ERROR)
      .setFooter({ text: EMBED_FOOTER })
      .setTimestamp(new Date());
    if (interaction.replied || interaction.deferred) {
      await interaction
        .followUp({ embeds: [embed], ephemeral: true })
        .catch(() => undefined);
    } else {
      await interaction
        .reply({ embeds: [embed], ephemeral: true })
        .catch(() => undefined);
    }
  }
});

registerEvents(client, store);

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  log.info(`received ${signal}, shutting down`);
  stopWatchdog();
  stopPresenceCycle();
  client.destroy();
  store.close();
  process.exit(0);
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

try {
  await client.login(config.token);
} catch (error) {
  log.error("login failed:", error);
  store.close();
  process.exit(1);
}
