/**
 * reply.ts - Send messages to Discord channels
 *
 * Tool: reply
 * Input: { chat_id: string, text: string, reply_to?: string, files?: string[] }
 * Output: { sent: number, message_ids: string[] }
 *
 * Features:
 * - Message chunking (2000 char limit)
 * - Newline-aware splitting
 * - File attachment support
 * - Reply-to functionality
 */

import * as fs from "node:fs";
import * as path from "node:path";
import type { Client, TextChannel, DMChannel } from "discord.js";
import type { ReplyInput, ReplyOutput, ValidationError } from "../../types/index.js";
import { Logger } from "../utils/logger.js";

const logger = Logger.getInstance();

export async function handleReply(
  client: Client,
  input: Record<string, unknown>
): Promise<ReplyOutput> {
  // Validate input
  const chatId = input.chat_id as string;
  const text = input.text as string;
  const replyTo = input.reply_to as string | undefined;
  const files = input.files as string[] | undefined;

  if (!chatId || typeof chatId !== "string") {
    throw new Error("chat_id is required and must be a string");
  }

  if (!text || typeof text !== "string") {
    throw new Error("text is required and must be a string");
  }

  if (text.length === 0) {
    throw new Error("text cannot be empty");
  }

  // Fetch channel
  let channel: TextChannel | DMChannel | null;
  try {
    channel = (await client.channels.fetch(chatId)) as TextChannel | DMChannel | null;
  } catch (error) {
    throw new Error(`Channel ${chatId} not found or not accessible`);
  }

  if (!channel || !("send" in channel)) {
    throw new Error(`Channel ${chatId} does not support messaging`);
  }

  // Validate files if provided
  const filePaths: string[] = [];
  if (files && files.length > 0) {
    for (const filePath of files) {
      if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
      }
      const stats = fs.statSync(filePath);
      if (stats.size > 26214400) {
        // 25MB limit
        throw new Error(`File too large (>25MB): ${filePath}`);
      }
      filePaths.push(filePath);
    }
  }

  // Chunk text using newline-aware splitting
  const chunks = chunkText(text, 2000);

  logger.debug("Sending reply", {
    chatId,
    chunks: chunks.length,
    files: filePaths.length,
  });

  // Send chunks
  const sentIds: string[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    const sendOptions: Record<string, unknown> = {
      content: chunk,
    };

    // Add reply reference to first chunk only
    if (i === 0 && replyTo) {
      sendOptions.reply = {
        messageId: replyTo,
      };
    }

    // Add files to last chunk only
    if (i === chunks.length - 1 && filePaths.length > 0) {
      sendOptions.files = filePaths;
    }

    try {
      const sent = await channel.send(sendOptions as Parameters<typeof channel.send>[0]);
      sentIds.push(sent.id);
      logger.debug("Sent message chunk", { messageId: sent.id, chunk: i + 1 });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error("Failed to send message chunk", {
        chunk: i + 1,
        error: msg,
      });
      throw new Error(`Failed to send message chunk ${i + 1}: ${msg}`);
    }
  }

  return {
    sent: sentIds.length,
    message_ids: sentIds,
  };
}

/**
 * Chunk text with newline-aware splitting
 *
 * Strategy (from ADR-005):
 * 1. Try paragraph boundary (\n\n)
 * 2. Try line boundary (\n)
 * 3. Try word boundary (space)
 * 4. Hard cut at limit
 */
function chunkText(text: string, limit: number = 2000): string[] {
  if (text.length <= limit) {
    return [text];
  }

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > limit) {
    let splitAt = limit;

    // Try paragraph boundary
    splitAt = remaining.lastIndexOf("\n\n", limit);
    if (splitAt !== -1) {
      chunks.push(remaining.slice(0, splitAt));
      remaining = remaining.slice(splitAt + 2).replace(/^\s+/, "");
      continue;
    }

    // Try line boundary
    splitAt = remaining.lastIndexOf("\n", limit);
    if (splitAt !== -1) {
      chunks.push(remaining.slice(0, splitAt));
      remaining = remaining.slice(splitAt + 1).replace(/^\s+/, "");
      continue;
    }

    // Try word boundary
    splitAt = remaining.lastIndexOf(" ", limit);
    if (splitAt !== -1) {
      chunks.push(remaining.slice(0, splitAt));
      remaining = remaining.slice(splitAt + 1).replace(/^\s+/, "");
      continue;
    }

    // Hard cut
    chunks.push(remaining.slice(0, limit));
    remaining = remaining.slice(limit).replace(/^\s+/, "");
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}
