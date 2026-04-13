/**
 * Claude Discord Enhanced - Type Definitions
 *
 * Core types for MCP server, state management, and Discord integration.
 */

// ── MCP Protocol Types ───────────────────────────────────────────────────────

export type DmPolicy = "pairing" | "allowlist" | "disabled";

export interface GroupPolicy {
  requireMention: boolean;
  allowFrom: string[]; // Empty = allow all in group
}

export interface AccessConfig {
  dmPolicy: DmPolicy;
  allowFrom: string[]; // Allowlisted user IDs for DMs
  groups: Record<string, GroupPolicy>; // Per-channel opt-in policies
  pending: Record<string, PendingEntry>; // Pending pairing codes
  mentionPatterns?: string[]; // Optional regex patterns for mention detection
  ackReaction?: string; // Emoji to react with on receipt
  replyToMode?: "off" | "first" | "all"; // Threading behavior
  textChunkLimit?: number; // Max chars per Discord message (default 2000)
  chunkMode?: "length" | "newline"; // Chunking strategy
}

export interface PendingEntry {
  senderId: string; // Discord user ID
  chatId: string; // DM channel ID
  createdAt: number;
  expiresAt: number; // 1 hour from creation
  replies: number; // Counter for reminder replies
}

export type GateResult =
  | { action: "deliver"; access: AccessConfig }
  | { action: "drop" }
  | { action: "pair"; code: string; isResend: boolean };

// ── Session State Types ──────────────────────────────────────────────────────

export interface SessionInfo {
  sessionId: string;
  channelId: string;
  userId: string;
  createdAt: number;
  lastActivity: number;
  messageCount: number;
  isActive: boolean;
}

export interface PersistedContext {
  sessionId: string;
  contentHash: string;
  contextData: string;
  savedAt: number;
  expiresAt: number;
}

// ── Message Types ───────────────────────────────────────────────────────────

export interface FormattedMessage {
  content: string;
  authorId: string;
  authorName: string;
  messageId: string;
  timestamp: string;
  attachmentCount: number;
  attachments?: AttachmentInfo[];
}

export interface AttachmentInfo {
  id: string;
  name: string;
  contentType: string;
  size: number;
  url: string;
}

export interface DownloadedAttachment {
  id: string;
  filename: string;
  originalName: string;
  contentType: string;
  size: number;
  path: string;
  downloadedAt: number;
}

// ── Tool Input/Output Types ─────────────────────────────────────────────────

export interface ReplyInput {
  chat_id: string;
  text: string;
  reply_to?: string;
  files?: string[];
}

export interface ReplyOutput {
  sent: number;
  message_ids: string[];
}

export interface FetchMessagesInput {
  channel: string;
  limit?: number;
}

export interface FetchMessagesOutput {
  messages: FormattedMessage[];
  total: number;
  oldest_first: boolean;
}

export interface DownloadAttachmentInput {
  chat_id: string;
  message_id: string;
}

export interface DownloadAttachmentOutput {
  attachments: DownloadedAttachment[];
}

export interface ReactInput {
  chat_id: string;
  message_id: string;
  emoji: string;
}

export interface EditMessageInput {
  chat_id: string;
  message_id: string;
  text: string;
}

// ── Permission Types ────────────────────────────────────────────────────────

export interface PermissionRequest {
  request_id: string;
  tool_name: string;
  description: string;
  input_preview: string;
  sent_at: number;
  expires_at: number;
}

export interface PermissionResponse {
  request_id: string;
  behavior: "allow" | "deny";
  respondent_id: string;
  respondent_name: string;
  responded_at: number;
}

// ── Scheduling Types ────────────────────────────────────────────────────────

export interface ScheduledMessage {
  schedule_id: string;
  channel_id: string;
  content: string;
  scheduled_for: number; // Unix timestamp
  created_at: number;
  status: "pending" | "sent" | "failed";
  error?: string;
}

// ── Event Types ──────────────────────────────────────────────────────────────

export interface MCPNotification {
  method: string;
  params: Record<string, unknown>;
}

export interface MessageMeta {
  chat_id: string;
  message_id: string;
  user: string;
  user_id: string;
  ts: string;
  attachment_count?: number;
  attachments?: string;
}

// ── Configuration Types ──────────────────────────────────────────────────────

export interface ServerConfig {
  logLevel: "debug" | "info" | "warn" | "error";
  mcp: {
    name: string;
    version: string;
  };
  discord: {
    intents: number[];
    maxRetries: number;
    retryDelay: number;
  };
  database: {
    path: string;
    logLevel: string;
  };
  features: {
    sessionPersistence: boolean;
    messageHistory: boolean;
    scheduling: boolean;
    webhooks: boolean;
  };
  limits: {
    maxChunkSize: number;
    maxAttachmentSize: number;
    maxFilesPerMessage: number;
    messageFetchLimit: number;
  };
}

// ── Error Types ──────────────────────────────────────────────────────────────

export class MCPError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "MCPError";
  }
}

export class AccessDeniedError extends MCPError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("access_denied", message, details);
    this.name = "AccessDeniedError";
  }
}

export class ChannelNotFoundError extends MCPError {
  constructor(channelId: string) {
    super(
      "channel_not_found",
      `Channel ${channelId} not found or not accessible`,
      { channelId }
    );
    this.name = "ChannelNotFoundError";
  }
}

export class ValidationError extends MCPError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("validation_error", message, details);
    this.name = "ValidationError";
  }
}

// ── Database Types ──────────────────────────────────────────────────────────

export interface DatabaseRecord {
  id: string;
  created_at: number;
  updated_at: number;
}

export interface MessageRecord extends DatabaseRecord {
  channel_id: string;
  message_id: string;
  author_id: string;
  author_name: string;
  content: string;
  timestamp: string;
}

export interface SessionRecord extends DatabaseRecord {
  session_id: string;
  channel_id: string;
  user_id: string;
  message_count: number;
  is_active: boolean;
}
