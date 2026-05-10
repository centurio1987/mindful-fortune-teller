import {
  CreateConversationRequestSchema,
  MessagesQuerySchema,
  SendMessageRequestSchema,
} from "@wrtn/shared";
import type { ErrorCode } from "@wrtn/shared";
// apps/server/routes/conversations.ts — POST /conversations, GET/POST /conversations/:id/messages
import type { BunRequest } from "bun";
import { verifyAuth } from "../middleware/auth";
import { apiError, apiSuccess } from "../middleware/error";
import * as conversationRepo from "../repositories/conversation-repo";
import * as conversationService from "../services/conversation-service";

export async function handleCreateConversation(req: BunRequest): Promise<Response> {
  const { userId } = await verifyAuth(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = CreateConversationRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const conv = await conversationService.createConversation(
      userId,
      parsed.data.conversationType,
      parsed.data.linkedFortuneId ?? null
    );
    return apiSuccess(
      { id: conv.id, conversationType: conv.conversationType, status: conv.status },
      201
    );
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}

export async function handleGetMessages(
  req: BunRequest<"/api/v1/conversations/:id/messages">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const conversationId = req.params.id;
  const url = new URL(req.url);
  const queryParsed = MessagesQuerySchema.safeParse(Object.fromEntries(url.searchParams));

  const limit = queryParsed.success ? queryParsed.data.limit : 30;
  const cursor = queryParsed.success ? queryParsed.data.cursor : undefined;

  // Verify ownership
  const conv = conversationRepo.findConversationById(conversationId);
  if (!conv) return apiError("CONVERSATION_NOT_FOUND", "Conversation not found", 404);
  if (conv.userId !== userId) return apiError("AUTH_INVALID", "Not authorized", 403);

  const messages = conversationRepo.getMessages(conversationId, limit, cursor);
  const nextCursor = messages.length === limit ? messages[messages.length - 1]?.sentAt : null;

  return apiSuccess({
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      isMemoryQuote: m.isMemoryQuote,
      quotedMemoryId: m.quotedMemoryId,
      sentAt: m.sentAt,
    })),
    nextCursor,
  });
}

export async function handlePostMessage(
  req: BunRequest<"/api/v1/conversations/:id/messages">
): Promise<Response> {
  const { userId } = await verifyAuth(req);
  const conversationId = req.params.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body");
  }

  const parsed = SendMessageRequestSchema.safeParse(body);
  if (!parsed.success)
    return apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Validation failed");

  try {
    const result = await conversationService.sendMessage(
      conversationId,
      userId,
      parsed.data.content
    );
    return apiSuccess(
      {
        userMessage: {
          id: result.userMessage.id,
          role: result.userMessage.role,
          content: result.userMessage.content,
          isMemoryQuote: result.userMessage.isMemoryQuote,
          quotedMemoryId: result.userMessage.quotedMemoryId,
          sentAt: result.userMessage.sentAt,
        },
        aiMessage: {
          id: result.aiMessage.id,
          role: result.aiMessage.role,
          content: result.aiMessage.content,
          isMemoryQuote: result.aiMessage.isMemoryQuote,
          quotedMemoryId: result.aiMessage.quotedMemoryId,
          sentAt: result.aiMessage.sentAt,
        },
        conversationTypeUpdated: result.conversationTypeUpdated,
        mirrorSuggestion: result.mirrorSuggestion,
        scrollSuggestion: result.scrollSuggestion,
        safetyConcern: result.safetyConcern,
      },
      201
    );
  } catch (err) {
    const e = err as { code?: ErrorCode; status?: number; message?: string };
    return apiError(e.code ?? "INTERNAL_ERROR", e.message ?? "Failed", e.status ?? 500);
  }
}
