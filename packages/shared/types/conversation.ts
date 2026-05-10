export interface Conversation {
  id: string;
  userId: string;
  partnerId: string;
  conversationType: "daily_chat" | "worry_consult" | "emotion_care" | "bonding" | "fortune_based";
  status: "active" | "ended";
  startedAt: string;
  endedAt: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  role: "user" | "ai";
  content: string;
  isMemoryQuote: boolean;
  quotedMemoryId: string | null;
  linkedFortuneId: string | null;
  sentAt: string;
}
