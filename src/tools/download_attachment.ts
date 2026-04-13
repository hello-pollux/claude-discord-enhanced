/**
 * download_attachment.ts - Download message attachments
 *
 * Tool: download_attachment
 * Input: { chat_id: string, message_id: string }
 * Output: { attachments: DownloadedAttachment[] }
 *
 * Features:
 * - Download attachments from messages
 * - Store in inbox/ directory
 * - Return file metadata
 * - Handle missing attachments gracefully
 */

import * as fs from "node:fs";
import * as path from "node:path";
import * as https from "node:https";
import type { Client, TextChannel, DMChannel, Message as DiscordMessage } from "discord.js";
import type { DownloadedAttachment, DownloadAttachmentOutput } from "../../types/index.js";
import { Logger } from "../utils/logger.js";

const logger = Logger.getInstance();

// Create inbox directory if needed
const INBOX_DIR = path.join(process.cwd(), "inbox");
if (!fs.existsSync(INBOX_DIR)) {
  fs.mkdirSync(INBOX_DIR, { recursive: true });
}

export async function handleDownloadAttachment(
  client: Client,
  input: Record<string, unknown>
): Promise<DownloadAttachmentOutput> {
  // Validate input
  const chatId = input.chat_id as string;
  const messageId = input.message_id as string;

  if (!chatId || typeof chatId !== "string") {
    throw new Error("chat_id is required and must be a string");
  }

  if (!messageId || typeof messageId !== "string") {
    throw new Error("message_id is required and must be a string");
  }

  // Fetch channel
  let channel: TextChannel | DMChannel | null;
  try {
    channel = (await client.channels.fetch(chatId)) as TextChannel | DMChannel | null;
  } catch (error) {
    throw new Error(`Channel ${chatId} not found or not accessible`);
  }

  if (!channel || !("messages" in channel)) {
    throw new Error(`Channel ${chatId} does not support attachments`);
  }

  // Fetch message
  let message: DiscordMessage;
  try {
    message = await channel.messages.fetch(messageId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Message ${messageId} not found: ${msg}`);
  }

  // Check for attachments
  if (message.attachments.size === 0) {
    logger.info("No attachments found", { messageId });
    return { attachments: [] };
  }

  logger.debug("Downloading attachments", {
    messageId,
    count: message.attachments.size,
  });

  // Download each attachment
  const attachments: DownloadedAttachment[] = [];
  for (const [, attachment] of message.attachments) {
    try {
      const fileName = `${Date.now()}_${sanitizeFilename(attachment.name || "file")}`;
      const filePath = path.join(INBOX_DIR, fileName);

      // Download file
      await downloadFile(attachment.url, filePath);

      const stats = fs.statSync(filePath);
      attachments.push({
        id: attachment.id,
        filename: fileName,
        originalName: attachment.name || "unnamed",
        contentType: attachment.contentType || "application/octet-stream",
        size: stats.size,
        path: filePath,
        downloadedAt: Date.now(),
      });

      logger.debug("Downloaded attachment", {
        filename: fileName,
        originalName: attachment.name,
        size: stats.size,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.warn("Failed to download attachment", {
        attachmentId: attachment.id,
        name: attachment.name,
        error: msg,
      });
      // Continue with next attachment on error
    }
  }

  return { attachments };
}

/**
 * Download file from URL using HTTPS
 */
function downloadFile(url: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(outputPath);

    https
      .get(url, (response) => {
        response.pipe(file);
        file.on("finish", () => {
          file.close();
          resolve();
        });
        file.on("error", (err) => {
          fs.unlink(outputPath, () => {
            // ignore error
          });
          reject(err);
        });
      })
      .on("error", (err) => {
        fs.unlink(outputPath, () => {
          // ignore error
        });
        reject(err);
      });
  });
}

/**
 * Sanitize filename to prevent path traversal and special characters
 */
function sanitizeFilename(name: string): string {
  return name
    .replace(/[\/\\:*?"<>|]/g, "_") // Replace invalid filename chars
    .replace(/\s+/g, "_") // Replace spaces
    .substring(0, 200); // Limit length
}
