// apps/server/services/journal-service.ts — Journal business logic
import Anthropic from "@anthropic-ai/sdk";
import type { Journal } from "@wrtn/shared";
import {
  type JournalToolType,
  buildJournalPromptRequest,
  parseJournalPromptResponse,
} from "../prompts/journal-prompt";
import * as journalRepo from "../repositories/journal-repo";
import * as memoryRepo from "../repositories/memory-repo";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface CreateJournalInput {
  userId: string;
  toolType: JournalToolType;
  content: string;
  emotionTags: Array<{
    emotion: string;
    colorCode: string;
    emoji: string;
    customWord?: string | null;
  }>;
  dynamicPromptUsed?: string | null;
  aiReferenceEnabled: boolean;
}

export interface UpdateJournalInput {
  content?: string;
  emotionTags?: Array<{
    emotion: string;
    colorCode: string;
    emoji: string;
    customWord?: string | null;
  }>;
  aiReferenceEnabled?: boolean;
}

/** Creates a new journal entry and triggers async keyword tree update. */
export async function createJournal(userId: string, input: CreateJournalInput): Promise<Journal> {
  const journal = journalRepo.create({
    id: crypto.randomUUID(),
    userId,
    toolType: input.toolType,
    content: input.content,
    emotionTags: input.emotionTags,
    dynamicPromptUsed: input.dynamicPromptUsed ?? null,
    aiReferenceEnabled: input.aiReferenceEnabled,
  });

  // Background: extract keywords from content and update tree.
  // Fire-and-forget; skip in test mode (would outlive the test's in-memory DB).
  if (input.content.trim() && process.env.NODE_ENV !== "test") {
    updateKeywordTreeBackground(userId, input.content).catch((err) =>
      console.error("[journal-service] keyword tree update failed", (err as Error).message)
    );
  }

  return journal;
}

/** Updates a journal entry. Verifies ownership first. */
export async function updateJournal(
  id: string,
  userId: string,
  input: UpdateJournalInput
): Promise<Journal> {
  const existing = journalRepo.findById(id);
  if (!existing) {
    throw Object.assign(new Error("Journal not found"), { code: "JOURNAL_NOT_FOUND", status: 404 });
  }
  if (existing.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }

  return journalRepo.update(id, {
    content: input.content,
    emotionTags: input.emotionTags,
    aiReferenceEnabled: input.aiReferenceEnabled,
  });
}

/** Deletes a journal. Verifies ownership first. */
export async function deleteJournal(id: string, userId: string): Promise<void> {
  const existing = journalRepo.findById(id);
  if (!existing) {
    throw Object.assign(new Error("Journal not found"), { code: "JOURNAL_NOT_FOUND", status: 404 });
  }
  if (existing.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  journalRepo.deleteById(id);
}

/** Returns a single journal by ID with ownership check. */
export function getJournalById(id: string, userId: string): Journal {
  const journal = journalRepo.findById(id);
  if (!journal) {
    throw Object.assign(new Error("Journal not found"), { code: "JOURNAL_NOT_FOUND", status: 404 });
  }
  if (journal.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  return journal;
}

/**
 * Returns the keyword and matching journals for a tree node.
 * Used by GET /journals/tree/nodes/:nodeId — clicking a keyword in the tree view
 * surfaces the journals that contributed to it.
 */
export function getJournalsForTreeNode(
  nodeId: string,
  userId: string
): {
  nodeKeyword: string;
  journals: Array<{ id: string; contentPreview: string; createdAt: string }>;
} {
  const node = journalRepo.findTreeNodeById(nodeId);
  if (!node) {
    throw Object.assign(new Error("Tree node not found"), { code: "NOT_FOUND", status: 404 });
  }
  if (node.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  return {
    nodeKeyword: node.keyword,
    journals: journalRepo.listJournalsByKeyword(userId, node.keyword),
  };
}

/**
 * Generates a dynamic journal writing prompt via Claude.
 * Uses recent journals and anonymized memory context as personalisation signals.
 */
export async function generateDynamicPrompt(
  userId: string,
  toolType: JournalToolType = "journal"
): Promise<{ prompt: string; followUpQuestions: string[]; toolType: JournalToolType }> {
  // Build anonymized context from recent journals (last 3)
  const recentJournals = journalRepo.listByUser(userId, 3);
  const recentJournalSummary =
    recentJournals.length > 0
      ? `최근 ${recentJournals.length}개의 저널이 있습니다 (내용 비공개).`
      : "";

  // Build anonymized memory context
  const memories = memoryRepo.listByUser(userId);
  const memoryContext =
    memories.length > 0
      ? memories
          .slice(0, 3)
          .map((m) => m.content)
          .join("; ")
      : "";

  const promptStr = buildJournalPromptRequest({ toolType, recentJournalSummary, memoryContext });

  try {
    const response = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 512,
      messages: [{ role: "user", content: promptStr }],
    });

    const rawText = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const output = parseJournalPromptResponse(rawText);
    return { ...output, toolType };
  } catch (err) {
    console.error("[journal-service] Claude API error", (err as Error).message);
    // Graceful fallback
    return {
      prompt: "오늘 마음 속에 있는 것을 자유롭게 써보세요.",
      followUpQuestions: ["지금 이 순간 가장 먼저 떠오르는 것은 무엇인가요?"],
      toolType,
    };
  }
}

/** Background keyword tree update — simple word extraction from content. */
async function updateKeywordTreeBackground(userId: string, content: string): Promise<void> {
  // Simple keyword extraction: words longer than 2 chars, remove punctuation
  const words = content
    .replace(/[^가-힣ᄀ-ᇿ㄰-㆏ꥠ-꥿ힰ-퟿a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 20); // limit to first 20 keywords

  if (words.length === 0) return;

  // Upsert nodes and edges for co-occurrence
  const nodeIds: string[] = [];
  for (const word of words) {
    const nodeId = journalRepo.upsertTreeNode(userId, word);
    nodeIds.push(nodeId);
  }

  // Create co-occurrence edges for adjacent pairs
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const from = nodeIds[i];
    const to = nodeIds[i + 1];
    if (from && to && from !== to) {
      journalRepo.upsertTreeEdge(from, to);
    }
  }
}
