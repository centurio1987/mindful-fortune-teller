// copy/ko.ts — single source of truth for user-facing Korean text
// TODO: fill in all copy strings

export const ko = {
  // Onboarding
  onboarding: {
    welcome: "마음챙김 포춘텔러에 오신 것을 환영해요",
    registerTab: "처음이에요",
    loginTab: "돌아왔어요",
    emailLabel: "이메일",
    passwordLabel: "비밀번호",
    registerSubmit: "시작할게요",
    loginSubmit: "로그인",
    selectPartner: "당신의 소울메이트를 선택해 주세요",
    selectPartnerHint: "카드를 스와이프해 파트너를 만나보세요",
    choosePartner: "이 파트너와 함께할게요",
    intimacyQuestion: "어떻게 불러드릴까요?",
    intimacyFormal: "존댓말로 편하게요",
    intimacyFormalDesc: "처음엔 정중하게, 익숙해지면 자연스럽게",
    intimacyCasual: "반말로 친하게요",
    intimacyCasualDesc: "처음부터 편하게 이야기해요",
    greetingTitle: "첫 인사",
    greetingAiFirst: "안녕하세요, 처음 뵙겠어요.",
    greetingAiFirstCasual: "안녕, 반가워.",
    greetingRespond: "응답하기",
    basicInfoTitle: "별자리를 읽으려면 몇 가지가 필요해요",
    basicInfoBirth: "생년월일",
    basicInfoTime: "태어난 시간",
    basicInfoTimeUnknown: "모름",
    basicInfoGender: "성별",
    basicInfoGenderMale: "남성",
    basicInfoGenderFemale: "여성",
    basicInfoGenderOther: "기타",
    basicInfoName: "이름 (또는 불리고 싶은 이름)",
    basicInfoLunar: "음력",
    basicInfoSubmit: "별에게 알려주기",
    mirrorInitTitle: "당신을 더 잘 알고 싶어요",
    mirrorInitSkip: "다음에 할게요",
    mirrorInitArea: {
      important_people: "소중한 사람들",
      life_scene: "인생의 장면",
      compass: "마음의 나침반",
    },
    firstFortuneTitle: "오늘의 별자리가 말해요",
    firstFortuneLoading: "별자리를 읽고 있어요…",
    scrollIntroTitle: "운명의 서 첫 장이 열렸어요",
    scrollIntroLoading: "첫 이야기를 쓰고 있어요…",
    scrollIntroContinue: "읽어볼게요",
    guideTitle: "이런 것들을 함께할 수 있어요",
    guideJournal: "오늘 마음을 기록해요",
    guideMirror: "나를 비추는 거울을 채워요",
    guideNotification: "알림을 받아도 될까요?",
    guideNotificationAllow: "네, 알려주세요",
    guideNotificationSkip: "괜찮아요",
    guideStart: "시작할게요",
  },

  // Today
  today: {
    greeting: "안녕하세요",
    todayFortune: "오늘의 운세",
    // TODO: add P010 copy
  },

  // Fortune
  fortune: {
    title: "운세",
    reveal: "운세 열람하기",
    monthly: "이달의 운세",
    yearly: "올해의 운세",
    card: "타로 카드",
    actionCareful: "조심",
    actionFocus: "집중",
    actionPrevent: "예방",
    notReady: "아직 별이 떠오르지 않았어요",
    generating: "별들의 흐름을 읽고 있어요…",
    error: "바람이 흐트러졌네요. 잠시 후 다시 들려드릴게요",
  },

  // Soulmate chat
  soulmate: {
    placeholder: "파트너에게 말을 건네 보세요",
    conversationTypes: {
      daily_chat: "일상 대화",
      worry_consult: "고민 상담",
      emotion_care: "감정 케어",
      bonding: "유대 강화",
      fortune_based: "운세 기반 대화",
    },
    chat: "파트너와 이야기하기",
    safetyTitle: "잠깐, 괜찮으신가요?",
    safetyDesc: "지금 많이 힘드신 것 같아요. 혼자 감당하지 않아도 돼요.",
    safetyHotline: "자살예방상담전화 1393",
    safetyHotlineDesc: "24시간, 무료, 익명",
    safetyBack: "대화로 돌아가기",
    // TODO: add P015~P017 copy
  },

  // Journal
  journal: {
    list: "나의 기록",
    write: "새 기록",
    emotion: "오늘의 감정",
    empty: "아직 기록이 없어요",
    tree: "키워드 탐색",
    editorPlaceholder: "오늘의 마음을 담아보세요",
    save: "저장",
    toolTypes: {
      letter: "편지",
      self_compassion: "자기자비 편지",
      value_clarification: "가치 명료화",
    },
    // TODO: add P018~P022 copy
  },

  // Mirror
  mirror: {
    title: "나의 거울",
    areas: {
      important_people: "소중한 사람들",
      life_scene: "인생의 장면",
      compass: "마음의 나침반",
      nowadays: "요즘",
    },
    empty: "아직 별이 떠오르지 않았어요",
    edit: "편집",
    addTag: "태그 추가",
    // TODO: add P023~P024 copy
  },

  // Scroll
  scroll: {
    title: "운명의 서",
    prelude: "서두 — 타고난 운명",
    chapters: "챕터 목록",
    noPages: "아직 이야기가 시작되지 않았어요",
    readPage: "읽어보기",
    leaveReaction: "소감 남기기",
    branchPoint: "이 시점의 갈래",
    reflectionTitle: "어떤 마음이 드셨어요?",
    reflectionHint: "솔직하게 말씀해 주세요",
    searchPlaceholder: "키워드로 찾기",
    branchMaintain: "이대로 나아가고 싶어요",
    branchMaintainDesc: "지금의 흐름이 맞는 것 같아요",
    branchChange: "변화가 필요한 것 같아요",
    branchChangeDesc: "다른 방향을 찾아보고 싶어요",
    branchAmbiguous: "잘 모르겠어요",
    branchAmbiguousDesc: "파트너와 이야기해볼게요",
    reflectionConfirm: "확인했어요",
    goToReflection: "소감 남기러 가기",
  },

  // Settings
  settings: {
    title: "설정",
    profile: "프로필",
    partner: "파트너 정보",
    notifications: "알림 설정",
    basicInfo: "기본 정보",
    memory: "AI 메모리 관리",
    accessibility: "접근성",
    logout: "로그아웃",
    memoryTitle: "AI가 기억하는 것들",
    memoryDesc: "파트너가 기억하는 맥락을 확인하고 삭제할 수 있어요",
    memoryDelete: "이 기억 삭제하기",
    memoryDeleteAll: "모든 기억 초기화",
    memoryDeleteConfirm: "정말 삭제할까요? 되돌릴 수 없어요.",
    notifDaily: "오늘의 운세",
    notifMilestone: "특별한 날 알림",
    notifPartner: "파트너 알림",
    accessibilityTitle: "접근성 설정",
    accessibilityReduceMotion: "애니메이션 줄이기",
    accessibilityFontSize: "글자 크기",
    accessibilityFontNormal: "보통",
    accessibilityFontLarge: "크게",
    partnerIntimacy: "친밀도",
    partnerSpeechTone: "말투",
    partnerSpeechFormal: "존댓말",
    partnerSpeechCasual: "반말",
  },

  // Navigation
  nav: {
    ariaLabel: "메인 네비게이션",
    today: "홈",
    fortune: "운세",
    soulmate: "소울메이트",
    journal: "저널",
    mirror: "거울",
    scroll: "운명의 서",
    settings: "설정",
    back: "뒤로",
  },

  // Common
  common: {
    save: "저장",
    cancel: "취소",
    confirm: "확인",
    delete: "삭제",
    loading: "불러오는 중...",
    error: "오류가 발생했어요",
    back: "뒤로",
  },
} as const;

export default ko;
