// apps/server/services/memory-service.ts — UserMemory business logic
import type { UserMemory } from "@wrtn/shared";
import * as memoryRepo from "../repositories/memory-repo";

/** Lists all non-expired memories for a user. */
export function listMemories(userId: string): UserMemory[] {
  return memoryRepo.listByUser(userId);
}

/** Deletes a memory (with ownership check). */
export function deleteMemory(memoryId: string, userId: string): void {
  const memory = memoryRepo.findById(memoryId);
  if (!memory) {
    throw Object.assign(new Error("Memory not found"), { code: "MEMORY_NOT_FOUND", status: 404 });
  }
  if (memory.userId !== userId) {
    throw Object.assign(new Error("Not authorized"), { code: "AUTH_INVALID", status: 403 });
  }
  memoryRepo.deleteById(memoryId);
}

/** Deletes every memory owned by the user. Mirror/Scroll content is preserved (api-spec). */
export function deleteAllMemories(userId: string): number {
  return memoryRepo.deleteAllByUser(userId);
}

/** Creates a memory record from a conversation or journal source. */
export function createMemory(input: {
  userId: string;
  memoryType: UserMemory["memoryType"];
  category: UserMemory["category"];
  content: string;
  sourceType: UserMemory["sourceType"];
  sourceId?: string | null;
  userConfirmed?: boolean;
  expiresAt?: string | null;
}): UserMemory {
  return memoryRepo.create({
    id: crypto.randomUUID(),
    ...input,
  });
}
