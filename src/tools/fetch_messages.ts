/**
 * fetch_messages.ts - Retrieve channel message history
 *
 * Tool: fetch_messages
 * Input: { channel: string, limit?: number }
 * Output: { messages: FormattedMessage[], total: number, oldest_first: boolean }
 *
 * Features:
 * - Fetch message history
 * - Format with timestamps, usernames, content
 * - Configurable limit (1-100, default 20)
 */

import type { Client, TextChannel, DMChannel } from "discord.js";
import type { FetchMessagesOutput, FormattedMessage } from "../../types/index.js";
import { Logger } from "../utils/logger.js";

const logger = Logger.getInstance();

export async function handleFetchMessages(
  client: Client,
  input: Record<string, unknown>
): Promise<FetchMessagesOutput> {
  // Validate input
  const channel = input.channel as string;
  let limit = input.limit as number | undefined;

  if (!channel || typeof channel !== "string") {
    throw new Error("channel is required and must be a string");
  }

  // Default limit and validation
  if (limit === undefined) {
    limit = 20;
  } else if (typeof limit !== "number" || limit < 1 || limit > 100) {
    throw new Error("limit must be a number between 1 and 100");
  }

  // Fetch channel
  let fetchChannel: TextChannel | DMChannel | null;
  try {
    fetchChannel = (await client.channels.fetch(channel)) as TextChannel | DMChannel | null;
  } catch (error) {
    throw new Error(`Channel ${channel} not found or not accessible`);
  }

  if (!fetchChannel || !("messages" in fetchChannel)) {
    throw new Error(`Channel ${channel} does not support message history`);
  }

  logger.debug("Fetching messages", {
    channelId: channel,
    limit,
  });

  // Fetch messages
  let discordMessages;
  try {
    const messageFetch = await fetchChannel.messages.fetch({
      limit,
    });
    // Reverse to get oldest first
    discordMessages = Array.from(messageFetch.values()).reverse();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error("Failed to fetch messages", { channelId: channel, error: msg });
    throw new Error(`Failed to fetch messages from ${channel}: ${msg}`);
  }

  // Format messages
  const messages: FormattedMessage[] = discordMessages.map((msg) => ({
    content: msg.content || "[empty message]",
    authorId: msg.author.id,
    authorName: msg.author.username,
    messageId: msg.id,
    timestamp: msg.createdAt.toISOString(),
    attachmentCount: msg.attachments.size,
    attachments:
      msg.attachments.size > 0
        ? Array.from(msg.attachments.values()).map((att) => ({
            id: att.id,
            name: att.name || "unnamed",
            contentType: att.contentType || "application/octet-stream",
            size: att.size,
            url: att.url,
          }))
        : undefined,
  }));

  logger.debug("Fetched messages", {
    channelId: channel,
    count: messages.length,
  });

  return {
    messages,
    total: messages.length,
    oldest_first: true,
  };
}
