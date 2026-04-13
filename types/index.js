/**
 * Claude Discord Enhanced - Type Definitions
 *
 * Core types for MCP server, state management, and Discord integration.
 */
// ── Error Types ──────────────────────────────────────────────────────────────
export class MCPError extends Error {
    constructor(code, message, details) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = "MCPError";
    }
}
export class AccessDeniedError extends MCPError {
    constructor(message, details) {
        super("access_denied", message, details);
        this.name = "AccessDeniedError";
    }
}
export class ChannelNotFoundError extends MCPError {
    constructor(channelId) {
        super("channel_not_found", `Channel ${channelId} not found or not accessible`, { channelId });
        this.name = "ChannelNotFoundError";
    }
}
export class ValidationError extends MCPError {
    constructor(message, details) {
        super("validation_error", message, details);
        this.name = "ValidationError";
    }
}
//# sourceMappingURL=index.js.map