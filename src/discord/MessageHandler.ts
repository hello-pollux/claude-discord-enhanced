/**
 * Message Handler - Formats Discord messages for MCP notification
 */

import type { Message as DiscordMessage } from "discord.js";
import type { FormattedMessage } from "../../types/index.js";

export class MessageHandler {
  /**
   * Format a Discord message for MCP notification to Claude
   */
  formatMessage(msg: DiscordMessage): FormattedMessage {
    const content = msg.content
      ? `${msg.author.username}: ${msg.content}`
      : `[empty message from ${msg.author.username}]`;

    return {
      content,
      authorId: msg.author.id,
      authorName: msg.author.username,
      messageId: msg.id,
      timestamp: msg.createdAt.toISOString(),
      attachmentCount: msg.attachments.size,
      attachments: Array.from(msg.attachments.values()).map((att) => ({
        id: att.id,
        name: att.name,
        contentType: att.contentType || "application/octet-stream",
        size: att.size,
        url: att.url,
      })),
    };
  }

  /**
   * Chunk text to fit Discord's 2000 character limit
   */
  chunkText(text: string, limit: number = 2000, mode: "length" | "newline" = "newline"): string[] {
    if (text.length <= limit) {
      return [text];
    }

    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > limit) {
      let splitAt = limit;

      if (mode === "newline") {
        // Try paragraph boundary
        splitAt = remaining.lastIndexOf("\n\n", limit);
        if (splitAt === -1) {
          // Try line boundary
          splitAt = remaining.lastIndexOf("\n", limit);
        }
        if (splitAt === -1) {
          // Try word boundary
          splitAt = remaining.lastIndexOf(" ", limit);
        }
        if (splitAt === -1) {
          // Hard cut
          splitAt = limit;
        }
      }

      chunks.push(remaining.slice(0, splitAt));
      remaining = remaining.slice(splitAt).replace(/^\s+/, "");
    }

    if (remaining.length > 0) {
      chunks.push(remaining);
    }

    return chunks;
  }

  /**
   * Sanitize attachment names to prevent tool output injection
   */
  sanitizeAttachmentName(name: string): string {
    return name.replace(/[\[\];\r\n]/g, "");
  }
}
