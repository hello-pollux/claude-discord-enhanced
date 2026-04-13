#!/usr/bin/env node

/**
 * Claude Discord Enhanced - MCP Server
 *
 * Main entry point for the MCP server that bridges Discord messaging with Claude.
 * Implements the Model Context Protocol over stdio, with support for stateful sessions,
 * message history, and permission-based tool access.
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { Client, GatewayIntentBits, Partials } from "discord.js";
import type { Message as DiscordMessage } from "discord.js";

import { loadConfig } from "./config/index.js";
import { DatabaseManager } from "./database/DatabaseManager.js";
import { SessionManager } from "./session/SessionManager.js";
import { MessageHandler } from "./discord/MessageHandler.js";
import { ToolDispatcher } from "./tools/ToolDispatcher.js";
import { AccessControl } from "./security/AccessControl.js";
import { Logger } from "./utils/logger.js";

// ── Global State ─────────────────────────────────────────────────────────────

const logger = Logger.getInstance();
const config = loadConfig();
const db = new DatabaseManager(config);
const sessionManager = new SessionManager(db);
const accessControl = new AccessControl(db);
const messageHandler = new MessageHandler();

// ── Discord Client ───────────────────────────────────────────────────────────

const discordClient = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel, Partials.Message],
});

// Initialize ToolDispatcher with Discord client
const toolDispatcher = new ToolDispatcher(db, sessionManager, discordClient);

// ── MCP Server ───────────────────────────────────────────────────────────────

const mcpServer = new Server({
  name: config.mcp.name,
  version: config.mcp.version,
});

/**
 * List all available tools exposed to Claude.
 */
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "reply",
        description: "Send a message to a Discord channel or DM",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Discord channel ID (DM or guild channel)",
            },
            text: {
              type: "string",
              description: "Message content",
            },
            reply_to: {
              type: "string",
              description: "Message ID to reply to (optional)",
            },
            files: {
              type: "array",
              items: { type: "string" },
              description: "Absolute file paths to attach (optional)",
            },
          },
          required: ["chat_id", "text"],
        },
      },
      {
        name: "fetch_messages",
        description: "Fetch message history from a channel",
        inputSchema: {
          type: "object",
          properties: {
            channel: {
              type: "string",
              description: "Channel ID to fetch from",
            },
            limit: {
              type: "number",
              description: "Number of messages (1-100, default 20)",
            },
          },
          required: ["channel"],
        },
      },
      {
        name: "download_attachment",
        description: "Download an attachment from a message",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Channel ID containing the message",
            },
            message_id: {
              type: "string",
              description: "Message ID with the attachment",
            },
          },
          required: ["chat_id", "message_id"],
        },
      },
      {
        name: "react",
        description: "Add an emoji reaction to a message",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Channel ID containing the message",
            },
            message_id: {
              type: "string",
              description: "Message ID to react to",
            },
            emoji: {
              type: "string",
              description: "Emoji (unicode or Discord custom format)",
            },
          },
          required: ["chat_id", "message_id", "emoji"],
        },
      },
      {
        name: "edit_message",
        description: "Edit a message sent by the bot",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Channel ID containing the message",
            },
            message_id: {
              type: "string",
              description: "Message ID to edit",
            },
            text: {
              type: "string",
              description: "New message content",
            },
          },
          required: ["chat_id", "message_id", "text"],
        },
      },
      {
        name: "retrieve_context",
        description: "Retrieve stored conversation context from a channel",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Channel ID to retrieve context from",
            },
            limit: {
              type: "number",
              description: "Max context records to retrieve (default 5)",
            },
          },
          required: ["chat_id"],
        },
      },
      {
        name: "store_context",
        description: "Store conversation context for later retrieval",
        inputSchema: {
          type: "object",
          properties: {
            chat_id: {
              type: "string",
              description: "Channel ID to store context in",
            },
            context_data: {
              type: "string",
              description: "Context data (JSON string or markdown)",
            },
          },
          required: ["chat_id", "context_data"],
        },
      },
    ],
  };
});

/**
 * Handle tool calls from Claude.
 */
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  logger.debug("Tool call", {
    tool: request.params.name,
    args: request.params.arguments,
  });

  try {
    const result = await toolDispatcher.dispatch(
      request.params.name,
      request.params.arguments as Record<string, unknown>
    );

    return {
      content: [
        {
          type: "text",
          text: typeof result === "string" ? result : JSON.stringify(result),
        },
      ],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("Tool execution failed", {
      tool: request.params.name,
      error: message,
    });

    return {
      content: [
        {
          type: "text",
          text: `Error: ${message}`,
        },
      ],
      isError: true,
    };
  }
});

// ── Discord Event Handlers ───────────────────────────────────────────────────

discordClient.once("ready", async () => {
  logger.info("Discord client ready", {
    userId: discordClient.user?.id,
    username: discordClient.user?.username,
    guildCount: discordClient.guilds.cache.size,
  });
});

discordClient.on("messageCreate", async (message: DiscordMessage) => {
  try {
    // Skip bot messages
    if (message.author.bot) return;

    // Gate check
    const gateResult = await accessControl.gate(message);

    if (gateResult.action === "drop") {
      logger.debug("Message dropped by access control", {
        userId: message.author.id,
        channelId: message.channelId,
      });
      return;
    }

    if (gateResult.action === "pair") {
      await message.reply(
        `Use \`/discord:access pair ${gateResult.code}\` in Claude Code to pair.`
      );
      return;
    }

    // Format and forward to Claude
    const formatted = messageHandler.formatMessage(message);

    mcpServer.notification({
      method: "notifications/claude/channel",
      params: {
        content: formatted.content,
        meta: {
          chat_id: message.channelId,
          message_id: message.id,
          user: message.author.username,
          user_id: message.author.id,
          ts: message.createdAt.toISOString(),
          attachment_count: message.attachments.size,
          attachments: Array.from(message.attachments.values())
            .map((att) => `${att.name} (${att.contentType}, ${Math.round(att.size / 1024)}KB)`)
            .join("\n"),
        },
      },
    });

    // Update session
    await sessionManager.updateActivity(message.channelId, message.author.id);
  } catch (error) {
    logger.error("Error handling message", {
      error: error instanceof Error ? error.message : String(error),
      channelId: message.channelId,
    });
  }
});

discordClient.on("error", (error) => {
  logger.error("Discord client error", {
    error: error.message,
    code: (error as any).code,
  });
});

// ── Server Startup ───────────────────────────────────────────────────────────

async function start() {
  try {
    // Initialize database
    logger.info("Initializing database...");
    await db.initialize();

    // Connect Discord client
    logger.info("Connecting to Discord...");
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) {
      throw new Error("DISCORD_BOT_TOKEN environment variable not set");
    }
    await discordClient.login(token);

    // Connect MCP server transport
    logger.info("Starting MCP server on stdio...");
    const transport = new StdioServerTransport();
    await mcpServer.connect(transport);

    logger.info("Claude Discord Enhanced MCP server started", {
      mcpName: config.mcp.name,
      mcpVersion: config.mcp.version,
    });
  } catch (error) {
    logger.error("Failed to start server", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

// ── Graceful Shutdown ────────────────────────────────────────────────────────

async function shutdown(signal: string) {
  logger.info("Shutting down", { signal });

  try {
    await discordClient.destroy();
    await db.close();
    logger.info("Shutdown complete");
    process.exit(0);
  } catch (error) {
    logger.error("Error during shutdown", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// ── Run ──────────────────────────────────────────────────────────────────────

start().catch((error) => {
  logger.error("Fatal startup error", {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
