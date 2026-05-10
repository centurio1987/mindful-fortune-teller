// apps/server/prompts/scroll-page.test.ts
import { expect, test } from "bun:test";
import { buildScrollPagePrompt, parseScrollPageResponse } from "./scroll-page";

test("buildScrollPagePrompt — includes partner name and theme", () => {
  const prompt = buildScrollPagePrompt({
    partnerName: "아라",
    partnerPersonalityTone: "따뜻하고 공감적",
    chapterTheme: "love",
    chapterType: "main",
    previousPages: [],
    triggerConversationSummary: "사랑하는 사람에 대한 이야기",
    memoryContext: "",
  });

  expect(prompt).toContain("아라");
  expect(prompt).toContain("JSON");
  expect(prompt).toContain("content");
});

test("buildScrollPagePrompt — prologue chapter type handled", () => {
  const prompt = buildScrollPagePrompt({
    partnerName: "루아",
    partnerPersonalityTone: "신비롭고 직관적",
    chapterTheme: null,
    chapterType: "prologue",
    previousPages: [],
    triggerConversationSummary: "",
    memoryContext: "",
  });

  expect(prompt).toContain("서두");
});

test("parseScrollPageResponse — parses valid JSON response", () => {
  const raw = JSON.stringify({
    content: "그 날의 기억은 여전히 선명했다. 작은 손의 온기, 처음으로 마주한 눈빛.",
    branchingSection: "이 인연은 어디로 이어질까?",
  });

  const output = parseScrollPageResponse(raw);

  expect(output.content).toContain("기억");
  expect(output.branchingSection).toBe("이 인연은 어디로 이어질까?");
});

test("parseScrollPageResponse — handles code block wrapped JSON", () => {
  const raw = '```json\n{"content": "이야기가 시작된다.", "branchingSection": null}\n```';

  const output = parseScrollPageResponse(raw);
  expect(output.content).toBe("이야기가 시작된다.");
  expect(output.branchingSection).toBeNull();
});

test("parseScrollPageResponse — fallback on invalid JSON", () => {
  const raw = "이야기가 조용히 펼쳐진다.";

  const output = parseScrollPageResponse(raw);
  expect(output.content).toBeTruthy();
  expect(output.branchingSection).toBeNull();
});
