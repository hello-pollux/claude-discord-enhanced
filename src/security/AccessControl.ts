/**
 * Access Control - Multi-layer access control for Discord messages
 *
 * Implements:
 * - DM policy (pairing, allowlist, disabled)
 * - Guild channel opt-in
 * - Mention detection
 * - Permission delegation
 */

import type { Message as DiscordMessage } from "discord.js";
import type { GateResult, AccessConfig } from "../../types/index.js";
import type { DatabaseManager } from "../database/DatabaseManager.js";

export class AccessControl {
  private db: DatabaseManager;
  private accessConfig: AccessConfig;
  private recentSentIds = new Set<string>();

  constructor(db: DatabaseManager) {
    this.db = db;
    this.accessConfig = {
      dmPolicy: (process.env.DISCORD_DM_POLICY as any) || "pairing",
      allowFrom: process.env.DISCORD_ALLOWED_USERS?.split(",") || [],
      groups: {},
      pending: {},
    };
  }

  /**
   * Gate check - Access control decision
   * Returns: deliver | drop | pair
   */
  async gate(msg: DiscordMessage): Promise<GateResult> {
    // DM branch
    if (msg.channel.isDMBased && msg.channel.isDMBased()) {
      return this.gateDM(msg);
    }

    // Guild branch
    return this.gateGuild(msg);
  }

  private async gateDM(msg: DiscordMessage): Promise<GateResult> {
    const userId = msg.author.id;

    // Check if user is in allowlist
    if (this.accessConfig.allowFrom.includes(userId)) {
      return { action: "deliver", access: this.accessConfig };
    }

    // Check policy
    if (this.accessConfig.dmPolicy === "allowlist") {
      return { action: "drop" };
    }

    if (this.accessConfig.dmPolicy === "disabled") {
      return { action: "drop" };
    }

    // Pairing mode: generate code
    const code = this.generatePairingCode();
    return { action: "pair", code, isResend: false };
  }

  private async gateGuild(msg: DiscordMessage): Promise<GateResult> {
    const channelId = msg.channelId;
    const policy = this.accessConfig.groups[channelId];

    // Channel not opted in
    if (!policy) {
      return { action: "drop" };
    }

    // Check allowlist
    if (policy.allowFrom.length > 0 && !policy.allowFrom.includes(msg.author.id)) {
      return { action: "drop" };
    }

    // Check mention requirement
    if (policy.requireMention) {
      const mentioned = await this.isMentioned(msg);
      if (!mentioned) {
        return { action: "drop" };
      }
    }

    return { action: "deliver", access: this.accessConfig };
  }

  private async isMentioned(msg: DiscordMessage): Promise<boolean> {
    // Check direct mention
    if (msg.mentions.has(msg.client.user!.id)) {
      return true;
    }

    // Check reply-to bot
    if (msg.reference) {
      try {
        const messageId = msg.reference?.messageId;
        if (messageId) {
          const replied = await msg.channel.messages.fetch(messageId);
          if (replied.author.id === msg.client.user!.id) {
            return true;
          }
        }
      } catch {
        // Message not found or not accessible
      }
    }

    // Check custom patterns
    if (this.accessConfig.mentionPatterns) {
      for (const pattern of this.accessConfig.mentionPatterns) {
        try {
          const regex = new RegExp(pattern, "i");
          if (regex.test(msg.content)) {
            return true;
          }
        } catch {
          // Invalid regex
        }
      }
    }

    return false;
  }

  private generatePairingCode(): string {
    const bytes = new Uint8Array(3);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  addRecentSentId(messageId: string): void {
    this.recentSentIds.add(messageId);
    // Keep set bounded (cap at 200)
    if (this.recentSentIds.size > 200) {
      const firstId = this.recentSentIds.values().next().value as string | undefined;
      if (firstId) {
        this.recentSentIds.delete(firstId);
      }
    }
  }
}
