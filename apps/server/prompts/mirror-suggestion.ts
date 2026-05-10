// prompts/mirror-suggestion.ts — Claude prompt for mirror tag suggestion

export interface MirrorSuggestionInput {
  conversationExcerpt: string;
  existingTags: Array<{ area: string; content: string }>;
}

export interface MirrorSuggestionOutput {
  suggestion: { area: string; content: string } | null;
}

/**
 * Builds the Claude prompt to detect and suggest mirror tags from conversation.
 * TODO: implement full prompt engineering
 */
export function buildMirrorSuggestionPrompt(input: MirrorSuggestionInput): string {
  // TODO: implement — parse conversation for mirror-relevant content
  return `Based on this conversation excerpt, suggest a mirror tag if appropriate.
Conversation: "${input.conversationExcerpt}"
Existing tags: ${JSON.stringify(input.existingTags)}

Areas: important_people, life_scene, compass, nowadays
Respond in JSON: { "suggestion": { "area": "...", "content": "..." } } or { "suggestion": null }`;
}

/**
 * Parses and validates the Claude response.
 * TODO: implement zod validation
 */
export function parseMirrorSuggestionResponse(raw: string): MirrorSuggestionOutput {
  try {
    return JSON.parse(raw) as MirrorSuggestionOutput;
  } catch {
    throw new Error(`Failed to parse mirror suggestion response: ${raw}`);
  }
}
