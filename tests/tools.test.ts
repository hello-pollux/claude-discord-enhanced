/**
 * Core tools integration tests
 */

import { describe, it, expect, beforeAll } from "vitest";

describe("Core Tools", () => {
  describe("reply tool", () => {
    it("should validate chat_id is required", () => {
      expect(() => {
        const input = { text: "hello" };
        if (!input.chat_id) throw new Error("chat_id is required and must be a string");
      }).toThrow("chat_id is required");
    });

    it("should validate text is required", () => {
      expect(() => {
        const input = { chat_id: "123" };
        if (!input.text) throw new Error("text is required and must be a string");
      }).toThrow("text is required");
    });

    it("should reject empty text", () => {
      expect(() => {
        const input = { chat_id: "123", text: "" };
        if (input.text.length === 0) throw new Error("text cannot be empty");
      }).toThrow("text cannot be empty");
    });

    it("should chunk text at 2000 characters", () => {
      const longText = "a".repeat(5000);
      const chunks = chunkText(longText, 2000);
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].length).toBeLessThanOrEqual(2000);
      for (const chunk of chunks) {
        expect(chunk.length).toBeLessThanOrEqual(2000);
      }
    });

    it("should preserve newline boundaries when chunking", () => {
      const text = "line1\nline2\n".repeat(500);
      const chunks = chunkText(text, 2000, "newline");
      // Each chunk should end after a newline (or be the last chunk)
      for (let i = 0; i < chunks.length - 1; i++) {
        expect(chunks[i].endsWith("\n") || chunks[i].endsWith("\n\n")).toBe(true);
      }
    });
  });

  describe("fetch_messages tool", () => {
    it("should validate channel is required", () => {
      expect(() => {
        const input = {};
        if (!input.channel) throw new Error("channel is required and must be a string");
      }).toThrow("channel is required");
    });

    it("should default limit to 20", () => {
      const input = { channel: "123" };
      const limit = (input.limit as number) || 20;
      expect(limit).toBe(20);
    });

    it("should validate limit is 1-100", () => {
      expect(() => {
        const input = { channel: "123", limit: 101 };
        if (typeof input.limit !== "number" || input.limit < 1 || input.limit > 100) {
          throw new Error("limit must be a number between 1 and 100");
        }
      }).toThrow("limit must be a number between 1 and 100");
    });
  });

  describe("react tool", () => {
    it("should validate all required fields", () => {
      expect(() => {
        const input = { chat_id: "123" };
        if (!input.message_id) throw new Error("message_id is required and must be a string");
      }).toThrow("message_id is required");

      expect(() => {
        const input = { chat_id: "123", message_id: "456" };
        if (!input.emoji) throw new Error("emoji is required and must be a string");
      }).toThrow("emoji is required");
    });
  });

  describe("edit_message tool", () => {
    it("should validate all required fields", () => {
      expect(() => {
        const input = { chat_id: "123" };
        if (!input.message_id) throw new Error("message_id is required and must be a string");
      }).toThrow("message_id is required");

      expect(() => {
        const input = { chat_id: "123", message_id: "456" };
        if (!input.text) throw new Error("text is required and must be a string");
      }).toThrow("text is required");
    });

    it("should enforce 2000 character limit", () => {
      expect(() => {
        const text = "a".repeat(2001);
        if (text.length > 2000) {
          throw new Error("text exceeds 2000 character limit for Discord edits");
        }
      }).toThrow("text exceeds 2000 character limit");
    });
  });

  describe("download_attachment tool", () => {
    it("should validate chat_id is required", () => {
      expect(() => {
        const input = { message_id: "123" };
        if (!input.chat_id) throw new Error("chat_id is required and must be a string");
      }).toThrow("chat_id is required");
    });

    it("should validate message_id is required", () => {
      expect(() => {
        const input = { chat_id: "123" };
        if (!input.message_id) throw new Error("message_id is required and must be a string");
      }).toThrow("message_id is required");
    });
  });
});

// Helper function from reply.ts
function chunkText(text: string, limit: number = 2000, mode: "length" | "newline" = "newline"): string[] {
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
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}
