# Claude Discord Enhanced

An enhanced Discord MCP (Model Context Protocol) plugin for Claude that enables bidirectional communication with Discord channels, session management, and conversation history persistence.

## Architecture

### Components

- **MCP Server** (Stdio transport)
  - Receives tool calls from Claude Code
  - Sends notifications when Discord messages arrive
  
- **Discord Client** (discord.js v14)
  - Listens for messageCreate events
  - Implements message gateway
  
- **Session Manager**
  - Tracks per-channel conversation state
  - Persists context to database
  
- **Access Control**
  - Multi-layer access control (DM policies, guild opt-in, mention detection)
  - Permission delegation with Discord buttons
  
- **Database**
  - SQLite for message history and session persistence
  - Message indexing for retrieval/search

## Installation

```bash
npm install
```

## Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Set required environment variables:
```bash
DISCORD_BOT_TOKEN=your_bot_token
```

## Development

```bash
# Run in development mode
npm run dev

# Run tests
npm run test

# Type check
npm run type-check

# Lint and format
npm run lint:fix
npm run format
```

## Project Structure

```
src/
├── server.ts              # MCP server entry point
├── config/                # Configuration management
├── database/              # SQLite database manager
├── session/               # Session state management
├── discord/               # Discord-specific handlers
├── security/              # Access control layer
├── tools/                 # Tool implementations
└── utils/                 # Logging, helpers

types/                      # TypeScript type definitions
tests/                      # Test suite
```

## Implementation Phases

### Phase 1: Foundation (Current)
- [x] MCP server skeleton
- [x] Discord client integration
- [x] Tool definitions
- [x] Access control layer (scaffold)
- [ ] Core tool implementations (reply, fetch_messages, react, edit_message, download_attachment)
- [ ] Basic error handling

### Phase 2: Session State & History
- [ ] SQLite schema and migrations
- [ ] Session persistence
- [ ] Message history indexing
- [ ] Context retrieval/storage tools
- [ ] Session hydration on reconnect

### Phase 3: Extensions
- [ ] Message scheduling (delay/cron)
- [ ] Full-text search
- [ ] Webhook receiver
- [ ] Rate limiting
- [ ] Audit logging
- [ ] Permission roles/groups

### Phase 4: Production
- [ ] Comprehensive test suite
- [ ] Deployment guide (Docker, systemd)
- [ ] Monitoring & error recovery
- [ ] Documentation & examples
- [ ] Performance optimization

## Tools

### Available Tools

- **reply** - Send a message to a Discord channel/DM
- **fetch_messages** - Retrieve message history from a channel
- **download_attachment** - Download a file from a message
- **react** - Add emoji reaction to a message
- **edit_message** - Edit a message sent by the bot
- **retrieve_context** - Get stored conversation context (Phase 2)
- **store_context** - Save conversation context (Phase 2)

### Future Tools

- **schedule_message** - Queue a message for later delivery
- **search_messages** - Full-text search in message history
- **permission_status** - Check status of permission requests

## Security Model

### DM Policy

- **pairing** (default): New users receive 1-hour pairing codes
- **allowlist**: Only pre-approved user IDs can DM
- **disabled**: No DM access

### Guild Channel Policy

- **Opt-in**: Channels must be explicitly registered
- **Mention requirement**: Optional per-channel
- **Allowlist**: Optional per-channel user restrictions

### Permission Delegation

- Tools can require user approval via Discord buttons
- Permission buttons visible to allowlisted users
- 5-letter codes prevent accidental approvals

## Development Status

⚠️ **This is a foundation/scaffold project**

The project structure and types are complete, but tool implementations are placeholders.
See `DEVELOPMENT.md` for implementation roadmap and technical decisions.

## Reference

- [Official Plugin Analysis](../mcp-analysis.md)
- [Architecture Decisions](../architecture-decisions.md)
- [MCP Spec](https://modelcontextprotocol.io/)
- [discord.js v14 Docs](https://discord.js.org/)
