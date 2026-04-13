/**
 * react.ts - Add emoji reactions to messages
 *
 * Tool: react
 * Input: { chat_id: string, message_id: string, emoji: string }
 * Output: { success: boolean }
 *
 * Features:
 * - Add emoji reactions (unicode or Discord custom)
 * - Validate emoji format
 * - Handle reaction errors gracefully
 */

import type { Client, TextChannel, DMChannel, Message as DiscordMessage } from "discord.js";
import { Logger } from "../utils/logger.js";

const logger = Logger.getInstance();

export async function handleReact(
  client: Client,
  input: Record<string, unknown>
): Promise<{ success: boolean }> {
  // Validate input
  const chatId = input.chat_id as string;
  const messageId = input.message_id as string;
  const emoji = input.emoji as string;

  if (!chatId || typeof chatId !== "string") {
    throw new Error("chat_id is required and must be a string");
  }

  if (!messageId || typeof messageId !== "string") {
    throw new Error("message_id is required and must be a string");
  }

  if (!emoji || typeof emoji !== "string") {
    throw new Error("emoji is required and must be a string");
  }

  // Fetch channel
  let channel: TextChannel | DMChannel | null;
  try {
    channel = (await client.channels.fetch(chatId)) as TextChannel | DMChannel | null;
  } catch (error) {
    throw new Error(`Channel ${chatId} not found or not accessible`);
  }

  if (!channel || !("messages" in channel)) {
    throw new Error(`Channel ${chatId} does not support reactions`);
  }

  // Fetch message
  let message: DiscordMessage;
  try {
    message = await channel.messages.fetch(messageId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Message ${messageId} not found: ${msg}`);
  }

  logger.debug("Adding reaction", {
    channelId: chatId,
    messageId,
    emoji,
  });

  // Add reaction
  try {
    await message.react(emoji);
    logger.debug("Reaction added", { messageId, emoji });
    return { success: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error("Failed to add reaction", {
      messageId,
      emoji,
      error: msg,
    });
    throw new Error(`Failed to add reaction: ${msg}`);
  }
}
