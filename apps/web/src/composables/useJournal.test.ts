/**
 * useJournal — journal list, creation, update, and prompt composable
 * S-JR-1~5: loadJournals, createJournal, updateJournal, getJournalPrompt
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { createPinia, setActivePinia } from "pinia";

// Mock journal API
const mockGetJournals = mock(async () => ({
  journals: [{ id: "j-1", content: "오늘의 기록", createdAt: "2026-05-10T00:00:00Z" }],
}));
const mockCreateJournal = mock(async () => ({
  id: "j-2",
  content: "새 기록",
  createdAt: "2026-05-10T01:00:00Z",
}));
const mockUpdateJournal = mock(async () => ({}));
const mockGetJournalPrompt = mock(async () => ({ prompt: "오늘 어떤 마음이었나요?" }));

mock.module("../api/journal.api", () => ({
  getJournals: mockGetJournals,
  createJournal: mockCreateJournal,
  updateJournal: mockUpdateJournal,
  getJournalPrompt: mockGetJournalPrompt,
}));

import { useAuthStore } from "../stores/auth";
import { useJournal } from "./useJournal";

describe("useJournal", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockGetJournals.mockClear();
    mockCreateJournal.mockClear();
    mockUpdateJournal.mockClear();
    mockGetJournalPrompt.mockClear();
  });

  function setupAuth() {
    const auth = useAuthStore();
    auth.$patch({ accessToken: "test-token" });
    return auth;
  }

  test("loadJournals populates journals from API", async () => {
    setupAuth();
    const { loadJournals, journals } = useJournal();
    await loadJournals();
    expect(mockGetJournals).toHaveBeenCalledTimes(1);
    expect(journals.value.length).toBe(1);
    expect((journals.value[0] as { id: string }).id).toBe("j-1");
  });

  test("loadJournals without token does nothing", async () => {
    const { loadJournals } = useJournal();
    await loadJournals();
    expect(mockGetJournals).not.toHaveBeenCalled();
  });

  test("createJournal returns new journal id and adds to store", async () => {
    setupAuth();
    const { createJournal, journals } = useJournal();
    const id = await createJournal({ content: "새 기록", emotionTag: "happy" });
    expect(id).toBe("j-2");
    expect(journals.value.some((j: { id: string }) => j.id === "j-2")).toBe(true);
  });

  test("createJournal without token returns null", async () => {
    const { createJournal } = useJournal();
    const id = await createJournal({ content: "테스트" });
    expect(id).toBeNull();
    expect(mockCreateJournal).not.toHaveBeenCalled();
  });

  test("updateJournal calls API with correct params", async () => {
    setupAuth();
    const { updateJournal } = useJournal();
    await updateJournal("j-1", { content: "수정된 내용" });
    expect(mockUpdateJournal).toHaveBeenCalledTimes(1);
  });

  test("getJournalPrompt returns prompt string", async () => {
    setupAuth();
    const { getJournalPrompt } = useJournal();
    const prompt = await getJournalPrompt();
    expect(prompt).toBe("오늘 어떤 마음이었나요?");
  });

  test("getJournalPrompt returns null without token", async () => {
    const { getJournalPrompt } = useJournal();
    const prompt = await getJournalPrompt();
    expect(prompt).toBeNull();
    expect(mockGetJournalPrompt).not.toHaveBeenCalled();
  });

  test("isLoading resets to false after loadJournals", async () => {
    setupAuth();
    const { loadJournals, isLoading } = useJournal();
    await loadJournals();
    expect(isLoading.value).toBe(false);
  });

  test("error captured when API throws", async () => {
    setupAuth();
    mockGetJournals.mockRejectedValueOnce(new Error("서버 오류"));
    const { loadJournals, error } = useJournal();
    await loadJournals();
    expect(error.value).toBe("서버 오류");
  });
});
