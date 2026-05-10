// apps/server/prompts/journal-prompt.test.ts
import { expect, test } from "bun:test";
import { buildJournalPromptRequest, parseJournalPromptResponse } from "./journal-prompt";

test("buildJournalPromptRequest — includes toolType in prompt", () => {
  const prompt = buildJournalPromptRequest({
    toolType: "self_compassion",
    recentJournalSummary: "최근 힘든 일이 있었음",
    memoryContext: "직장 스트레스",
  });

  expect(prompt).toContain("self_compassion");
  expect(prompt).toContain("JSON");
  expect(prompt).toContain("prompt");
});

test("parseJournalPromptResponse — parses valid JSON response", () => {
  const raw = JSON.stringify({
    prompt: "오늘 자신에게 가장 필요한 위로는 무엇인가요?",
    followUpQuestions: ["지금 이 순간 가장 힘든 감정은?", "스스로에게 한 마디 건넨다면?"],
  });

  const output = parseJournalPromptResponse(raw);

  expect(output.prompt).toBe("오늘 자신에게 가장 필요한 위로는 무엇인가요?");
  expect(output.followUpQuestions).toHaveLength(2);
});

test("parseJournalPromptResponse — handles code block wrapped JSON", () => {
  const raw = '```json\n{"prompt": "오늘의 글쓰기 주제", "followUpQuestions": ["Q1"]}\n```';

  const output = parseJournalPromptResponse(raw);
  expect(output.prompt).toBe("오늘의 글쓰기 주제");
});

test("parseJournalPromptResponse — fallback on invalid JSON", () => {
  const raw = "오늘 마음에 무엇이 있나요?";

  const output = parseJournalPromptResponse(raw);
  expect(output.prompt).toBeTruthy();
  expect(output.followUpQuestions.length).toBeGreaterThan(0);
});

test("parseJournalPromptResponse — partial fallback when schema doesn't match", () => {
  const raw = JSON.stringify({ prompt: "글쓰기 시작하기", unexpectedField: 123 });

  // Missing followUpQuestions — schema validation fails, partial fallback applies
  const output = parseJournalPromptResponse(raw);
  expect(output.prompt).toBeTruthy();
  expect(output.followUpQuestions).toBeDefined();
});
