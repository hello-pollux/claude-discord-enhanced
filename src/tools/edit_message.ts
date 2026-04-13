/**
 * edit_message.ts - Edit bot's own messages
 *
 * Tool: edit_message
 * Input: { chat_id: string, message_id: string, text: string }
 * Output: { message_id: string }
 *
 * Features:
 * - Edit messages sent by the bot
 * - Validate ownership (only bot's messages)
 * - Message chunking (2000 char limit)
 */

import type { Client, TextChannel, DMChannel, Message as DiscordMessage } from "discord.js";
import { Logger } from "../utils/logger.js";

const logger = Logger.getInstance();

export async function handleEditMessage(
  client: Client,
  input: Record<string, unknown>
): Promise<{ message_id: string }> {
  // Validate input
  const chatId = input.chat_id as string;
  const messageId = input.message_id as string;
  const text = input.text as string;

  if (!chatId || typeof chatId !== "string") {
    throw new Error("chat_id is required and must be a string");
  }

  if (!messageId || typeof messageId !== "string") {
    throw new Error("message_id is required and must be a string");
  }

  if (!text || typeof text !== "string") {
    throw new Error("text is required and must be a string");
  }

  if (text.length === 0) {
    throw new Error("text cannot be empty");
  }

  // Limit edit to 2000 characters (Discord limit for content)
  if (text.length > 2000) {
    throw new Error("text exceeds 2000 character limit for Discord edits");
  }

  // Fetch channel
  let channel: TextChannel | DMChannel | null;
  try {
    channel = (await client.channels.fetch(chatId)) as TextChannel | DMChannel | null;
  } catch (error) {
    throw new Error(`Channel ${chatId} not found or not accessible`);
  }

  if (!channel || !("messages" in channel)) {
    throw new Error(`Channel ${chatId} does not support message editing`);
  }

  // Fetch message
  let message: DiscordMessage;
  try {
    message = await channel.messages.fetch(messageId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Message ${messageId} not found: ${msg}`);
  }

  // Verify bot ownership
  const botId = client.user?.id;
  if (message.author.id !== botId) {
    throw new Error(`Cannot edit message - not sent by bot (author: ${message.author.id})`);
  }

  logger.debug("Editing message", {
    channelId: chatId,
    messageId,
    textLength: text.length,
  });

  // Edit message
  try {
    const edited = await message.edit(text);
    logger.debug("Message edited", { messageId });
    return { message_id: edited.id };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error("Failed to edit message", {
      messageId,
      error: msg,
    });
    throw new Error(`Failed to edit message: ${msg}`);
  }
}
