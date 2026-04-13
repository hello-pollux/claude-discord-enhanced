/**
 * Tool Dispatcher - Routes tool calls to implementations
 *
 * Phase 1: Core tools implemented
 * - reply, fetch_messages, download_attachment, react, edit_message
 *
 * Phase 2: Context storage (deferred)
 * - retrieve_context, store_context
 *
 * Phase 3: Advanced features (deferred)
 * - schedule_message, search_messages
 */

import type { Client } from "discord.js";
import type { DatabaseManager } from "../database/DatabaseManager.js";
import type { SessionManager } from "../session/SessionManager.js";
import { handleReply } from "./reply.js";
import { handleFetchMessages } from "./fetch_messages.js";
import { handleDownloadAttachment } from "./download_attachment.js";
import { handleReact } from "./react.js";
import { handleEditMessage } from "./edit_message.js";

export class ToolDispatcher {
  private db: DatabaseManager;
  private sessionManager: SessionManager;
  private discordClient: Client;

  constructor(db: DatabaseManager, sessionManager: SessionManager, discordClient: Client) {
    this.db = db;
    this.sessionManager = sessionManager;
    this.discordClient = discordClient;
  }

  async dispatch(toolName: string, args: Record<string, unknown>): Promise<unknown> {
    switch (toolName) {
      case "reply":
        return this.reply(args);
      case "fetch_messages":
        return this.fetchMessages(args);
      case "download_attachment":
        return this.downloadAttachment(args);
      case "react":
        return this.react(args);
      case "edit_message":
        return this.editMessage(args);
      case "retrieve_context":
        return this.retrieveContext(args);
      case "store_context":
        return this.storeContext(args);
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  private async reply(args: Record<string, unknown>): Promise<unknown> {
    return handleReply(this.discordClient, args);
  }

  private async fetchMessages(args: Record<string, unknown>): Promise<unknown> {
    return handleFetchMessages(this.discordClient, args);
  }

  private async downloadAttachment(args: Record<string, unknown>): Promise<unknown> {
    return handleDownloadAttachment(this.discordClient, args);
  }

  private async react(args: Record<string, unknown>): Promise<unknown> {
    return handleReact(this.discordClient, args);
  }

  private async editMessage(args: Record<string, unknown>): Promise<unknown> {
    return handleEditMessage(this.discordClient, args);
  }

  private async retrieveContext(args: Record<string, unknown>): Promise<unknown> {
    // TODO: Phase 2: Implement retrieve_context tool
    // Query stored context from database
    const chatId = args.chat_id as string;
    const limit = (args.limit as number) || 5;
    return this.sessionManager.retrieveContext(chatId);
  }

  private async storeContext(args: Record<string, unknown>): Promise<unknown> {
    // TODO: Phase 2: Implement store_context tool
    // Save context to database
    const chatId = args.chat_id as string;
    const contextData = args.context_data as string;
    await this.sessionManager.storeContext(chatId, contextData);
    return { stored: true };
  }
}
