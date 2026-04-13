/**
 * Claude Discord Enhanced - Type Definitions
 *
 * Core types for MCP server, state management, and Discord integration.
 */
export type DmPolicy = "pairing" | "allowlist" | "disabled";
export interface GroupPolicy {
    requireMention: boolean;
    allowFrom: string[];
}
export interface AccessConfig {
    dmPolicy: DmPolicy;
    allowFrom: string[];
    groups: Record<string, GroupPolicy>;
    pending: Record<string, PendingEntry>;
    mentionPatterns?: string[];
    ackReaction?: string;
    replyToMode?: "off" | "first" | "all";
    textChunkLimit?: number;
    chunkMode?: "length" | "newline";
}
export interface PendingEntry {
    senderId: string;
    chatId: string;
    createdAt: number;
    expiresAt: number;
    replies: number;
}
export type GateResult = {
    action: "deliver";
    access: AccessConfig;
} | {
    action: "drop";
} | {
    action: "pair";
    code: string;
    isResend: boolean;
};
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
export interface ScheduledMessage {
    schedule_id: string;
    channel_id: string;
    content: string;
    scheduled_for: number;
    created_at: number;
    status: "pending" | "sent" | "failed";
    error?: string;
}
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
export declare class MCPError extends Error {
    code: string;
    details?: Record<string, unknown> | undefined;
    constructor(code: string, message: string, details?: Record<string, unknown> | undefined);
}
export declare class AccessDeniedError extends MCPError {
    constructor(message: string, details?: Record<string, unknown>);
}
export declare class ChannelNotFoundError extends MCPError {
    constructor(channelId: string);
}
export declare class ValidationError extends MCPError {
    constructor(message: string, details?: Record<string, unknown>);
}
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
//# sourceMappingURL=index.d.ts.map