/**
 * Configuration loader - reads from environment and validates
 */

import * as fs from "node:fs";
import * as path from "node:path";
import type { ServerConfig } from "../../types/index.js";

export function loadConfig(): ServerConfig {
  // Load .env if it exists
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)$/);
      if (match) {
        const [, key, value] = match;
        if (!process.env[key]) {
          process.env[key] = value.trim();
        }
      }
    }
  }

  const config: ServerConfig = {
    logLevel: (process.env.LOG_LEVEL as any) || "info",
    mcp: {
      name: process.env.MCP_SERVER_NAME || "claude-discord-enhanced",
      version: process.env.MCP_SERVER_VERSION || "0.1.0",
    },
    discord: {
      intents: [1024, 256, 32768, 512], // Guilds, MessageContent, DirectMessages, GuildMessages
      maxRetries: 3,
      retryDelay: 1000,
    },
    database: {
      path: process.env.DB_PATH || "./data/discord-bot.db",
      logLevel: process.env.DB_LOG_LEVEL || "info",
    },
    features: {
      sessionPersistence: process.env.ENABLE_SESSION_PERSISTENCE !== "false",
      messageHistory: process.env.ENABLE_MESSAGE_HISTORY !== "false",
      scheduling: process.env.ENABLE_SCHEDULING === "true",
      webhooks: process.env.ENABLE_WEBHOOKS === "true",
    },
    limits: {
      maxChunkSize: parseInt(process.env.MAX_MESSAGE_CHUNK_SIZE || "2000"),
      maxAttachmentSize: parseInt(process.env.MAX_ATTACHMENT_SIZE || "26214400"),
      maxFilesPerMessage: parseInt(process.env.MAX_FILES_PER_MESSAGE || "10"),
      messageFetchLimit: parseInt(process.env.MESSAGE_FETCH_LIMIT || "100"),
    },
  };

  return config;
}
