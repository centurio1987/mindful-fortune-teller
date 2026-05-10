-- apps/server/db/schema.sql
-- Master schema for mindful fortune-teller app
-- Generated from data-model.md ERD

CREATE TABLE IF NOT EXISTS User (
  id                    TEXT PRIMARY KEY,
  name                  TEXT NOT NULL,
  email                 TEXT NOT NULL UNIQUE,
  passwordHash          TEXT NOT NULL,
  birthDate             TEXT NOT NULL,
  birthCalendarType     TEXT NOT NULL DEFAULT 'solar' CHECK(birthCalendarType IN ('solar', 'lunar')),
  birthTime             TEXT,
  birthTimeUnknown      INTEGER NOT NULL DEFAULT 0,
  gender                TEXT NOT NULL CHECK(gender IN ('F', 'M')),
  selectedPartnerId     TEXT REFERENCES AIPartner(id),
  onboardingCompleted   INTEGER NOT NULL DEFAULT 0,
  onboardingStep        TEXT NOT NULL DEFAULT 'partner_select'
                          CHECK(onboardingStep IN ('partner_select', 'intimacy', 'basic_info', 'mirror', 'completed')),
  mirrorOnboardingVisited INTEGER NOT NULL DEFAULT 0 CHECK(mirrorOnboardingVisited IN (0, 1)),
  speechTonePreference  TEXT NOT NULL DEFAULT 'formal' CHECK(speechTonePreference IN ('formal', 'casual')),
  speechToneUserInitiated INTEGER NOT NULL DEFAULT 0,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS UserRefreshToken (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  token     TEXT NOT NULL UNIQUE,
  expiresAt TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS AIPartner (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  nameEn           TEXT NOT NULL,
  description      TEXT NOT NULL,
  illustrationUrl  TEXT NOT NULL,
  personalityTone  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS UserPartnerRelation (
  id                  TEXT PRIMARY KEY,
  userId              TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId           TEXT NOT NULL REFERENCES AIPartner(id),
  intimacyScore       INTEGER NOT NULL DEFAULT 0,
  conversationCount   INTEGER NOT NULL DEFAULT 0,
  currentSpeechTone   TEXT NOT NULL DEFAULT 'formal' CHECK(currentSpeechTone IN ('formal', 'casual')),
  speechToneSwitched  INTEGER NOT NULL DEFAULT 0,
  firstContactAt      TEXT NOT NULL DEFAULT (datetime('now')),
  lastInteractionAt   TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(userId, partnerId)
);

CREATE TABLE IF NOT EXISTS UserMemory (
  id            TEXT PRIMARY KEY,
  userId        TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  memoryType    TEXT NOT NULL CHECK(memoryType IN ('basic_info', 'daily_context', 'growth_narrative')),
  category      TEXT NOT NULL CHECK(category IN ('nickname', 'important_people', 'life_scene', 'compass', 'nowadays')),
  content       TEXT NOT NULL,
  sourceType    TEXT NOT NULL CHECK(sourceType IN ('conversation', 'journal', 'user_direct')),
  sourceId      TEXT NOT NULL,
  userConfirmed INTEGER NOT NULL DEFAULT 0,
  recordedAt    TEXT NOT NULL DEFAULT (datetime('now')),
  expiresAt     TEXT
);

CREATE TABLE IF NOT EXISTS Journal (
  id                TEXT PRIMARY KEY,
  userId            TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  toolType          TEXT NOT NULL DEFAULT 'journal'
                      CHECK(toolType IN ('journal', 'letter', 'self_compassion', 'value_clarification')),
  content           TEXT NOT NULL DEFAULT '',
  voiceUrl          TEXT,
  photoUrl          TEXT,
  dynamicPromptUsed TEXT,
  aiReferenceEnabled INTEGER NOT NULL DEFAULT 1,
  createdAt         TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS JournalEmotionTag (
  id          TEXT PRIMARY KEY,
  journalId   TEXT NOT NULL REFERENCES Journal(id) ON DELETE CASCADE,
  emotion     TEXT NOT NULL CHECK(emotion IN ('happy', 'sad', 'angry', 'fearful', 'calm', 'lethargic', 'love')),
  colorCode   TEXT NOT NULL,
  emoji       TEXT NOT NULL,
  customWord  TEXT,
  taggedAt    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS JournalTreeNode (
  id            TEXT PRIMARY KEY,
  userId        TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  keyword       TEXT NOT NULL,
  frequency     INTEGER NOT NULL DEFAULT 1,
  recencyWeight REAL NOT NULL DEFAULT 1.0,
  lastSeenAt    TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(userId, keyword)
);

CREATE TABLE IF NOT EXISTS JournalTreeEdge (
  id                TEXT PRIMARY KEY,
  fromNodeId        TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
  toNodeId          TEXT NOT NULL REFERENCES JournalTreeNode(id) ON DELETE CASCADE,
  coOccurrenceCount INTEGER NOT NULL DEFAULT 1,
  UNIQUE(fromNodeId, toNodeId)
);

CREATE TABLE IF NOT EXISTS Mirror (
  id               TEXT PRIMARY KEY,
  userId           TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
  nickname         TEXT,
  selfIntroduction TEXT,
  clarityScore     REAL NOT NULL DEFAULT 0.0,
  createdAt        TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS MirrorTag (
  id             TEXT PRIMARY KEY,
  mirrorId       TEXT NOT NULL REFERENCES Mirror(id) ON DELETE CASCADE,
  area           TEXT NOT NULL CHECK(area IN ('important_people', 'life_scene', 'compass', 'nowadays')),
  content        TEXT NOT NULL,
  sourceType     TEXT NOT NULL CHECK(sourceType IN ('user_direct', 'ai_suggestion', 'value_clarification')),
  isActive       INTEGER NOT NULL DEFAULT 1,
  userConfirmed  INTEGER NOT NULL DEFAULT 0,
  clarityDecayAt TEXT,
  createdAt      TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS Conversation (
  id               TEXT PRIMARY KEY,
  userId           TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId        TEXT NOT NULL REFERENCES AIPartner(id),
  conversationType TEXT NOT NULL DEFAULT 'daily_chat'
                     CHECK(conversationType IN ('daily_chat', 'worry_consult', 'emotion_care', 'bonding', 'fortune_based')),
  status           TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'ended')),
  startedAt        TEXT NOT NULL DEFAULT (datetime('now')),
  endedAt          TEXT
);

CREATE TABLE IF NOT EXISTS Message (
  id               TEXT PRIMARY KEY,
  conversationId   TEXT NOT NULL REFERENCES Conversation(id) ON DELETE CASCADE,
  role             TEXT NOT NULL CHECK(role IN ('user', 'ai')),
  content          TEXT NOT NULL,
  isMemoryQuote    INTEGER NOT NULL DEFAULT 0,
  quotedMemoryId   TEXT REFERENCES UserMemory(id),
  linkedFortuneId  TEXT REFERENCES DailyFortune(id),
  sentAt           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS FortuneCard (
  id              TEXT PRIMARY KEY,
  cardName        TEXT NOT NULL,
  cardNameEn      TEXT NOT NULL,
  arcanaType      TEXT NOT NULL DEFAULT 'major',
  arcanaNumber    INTEGER NOT NULL CHECK(arcanaNumber >= 0 AND arcanaNumber <= 21),
  illustrationUrl TEXT NOT NULL,
  keywords        TEXT NOT NULL,
  uprightMeaning  TEXT NOT NULL,
  reversedMeaning TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS DailyFortune (
  id                  TEXT PRIMARY KEY,
  userId              TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  partnerId           TEXT NOT NULL REFERENCES AIPartner(id),
  fortuneType         TEXT NOT NULL CHECK(fortuneType IN ('daily', 'monthly', 'yearly')),
  period              TEXT NOT NULL,
  sajuData            TEXT NOT NULL,
  tarotCardId         TEXT REFERENCES FortuneCard(id),
  headlineText        TEXT NOT NULL DEFAULT '',
  fullContent         TEXT NOT NULL DEFAULT '',
  actionFrameCareful  TEXT NOT NULL DEFAULT '',
  actionFrameFocus    TEXT NOT NULL DEFAULT '',
  actionFramePrevent  TEXT NOT NULL DEFAULT '',
  viewed              INTEGER NOT NULL DEFAULT 0,
  generatedAt         TEXT NOT NULL DEFAULT (datetime('now')),
  viewedAt            TEXT,
  UNIQUE(userId, fortuneType, period)
);

CREATE TABLE IF NOT EXISTS ScrollOfDestiny (
  id                 TEXT PRIMARY KEY,
  userId             TEXT NOT NULL UNIQUE REFERENCES User(id) ON DELETE CASCADE,
  partnerId          TEXT NOT NULL REFERENCES AIPartner(id),
  hasPrologueChapter INTEGER NOT NULL DEFAULT 0,
  createdAt          TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ScrollChapter (
  id              TEXT PRIMARY KEY,
  scrollId        TEXT NOT NULL REFERENCES ScrollOfDestiny(id) ON DELETE CASCADE,
  parentChapterId TEXT REFERENCES ScrollChapter(id),
  chapterType     TEXT NOT NULL CHECK(chapterType IN ('prologue', 'main', 'sub')),
  title           TEXT NOT NULL,
  theme           TEXT NOT NULL DEFAULT 'etc'
                    CHECK(theme IN ('love', 'career', 'family', 'self', 'etc')),
  chapterOrder    INTEGER NOT NULL DEFAULT 0,
  createdAt       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ScrollPage (
  id                   TEXT PRIMARY KEY,
  chapterId            TEXT NOT NULL REFERENCES ScrollChapter(id) ON DELETE CASCADE,
  content              TEXT NOT NULL,
  branchingSection     TEXT NOT NULL DEFAULT '',
  userReaction         TEXT CHECK(userReaction IN ('accept', 'want_change', 'silent')),
  userFeedback         TEXT,
  userEmotion          TEXT CHECK(userEmotion IN ('happy', 'sad', 'angry', 'fearful', 'calm', 'lethargic', 'love')),
  sourceConversationId TEXT REFERENCES Conversation(id),
  notificationSent     INTEGER NOT NULL DEFAULT 0,
  createdAt            TEXT NOT NULL DEFAULT (datetime('now')),
  readAt               TEXT
);

CREATE TABLE IF NOT EXISTS FortuneNotification (
  id               TEXT PRIMARY KEY,
  userId           TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  notificationType TEXT NOT NULL
                     CHECK(notificationType IN (
                       'scroll_new_page', 'scroll_new_chapter',
                       'monthly_fortune', 'yearly_fortune', 'journal_reminder'
                     )),
  referenceId      TEXT NOT NULL DEFAULT '',
  isRead           INTEGER NOT NULL DEFAULT 0,
  isPersistent     INTEGER NOT NULL DEFAULT 0,
  triggeredAt      TEXT NOT NULL DEFAULT (datetime('now')),
  readAt           TEXT,
  expiresAt        TEXT
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_user_refresh_token_userId ON UserRefreshToken(userId);
CREATE INDEX IF NOT EXISTS idx_user_refresh_token_token ON UserRefreshToken(token);
CREATE INDEX IF NOT EXISTS idx_user_memory_userId ON UserMemory(userId);
CREATE INDEX IF NOT EXISTS idx_journal_userId ON Journal(userId);
CREATE INDEX IF NOT EXISTS idx_journal_emotion_tag_journalId ON JournalEmotionTag(journalId);
CREATE INDEX IF NOT EXISTS idx_journal_tree_node_userId ON JournalTreeNode(userId);
CREATE INDEX IF NOT EXISTS idx_conversation_userId ON Conversation(userId);
CREATE INDEX IF NOT EXISTS idx_message_conversationId ON Message(conversationId);
CREATE INDEX IF NOT EXISTS idx_daily_fortune_userId ON DailyFortune(userId);
CREATE INDEX IF NOT EXISTS idx_scroll_chapter_scrollId ON ScrollChapter(scrollId);
CREATE INDEX IF NOT EXISTS idx_scroll_page_chapterId ON ScrollPage(chapterId);
CREATE INDEX IF NOT EXISTS idx_fortune_notification_userId ON FortuneNotification(userId);
