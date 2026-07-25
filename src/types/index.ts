export type Arcana = 'major' | 'minor';
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';
export type Rank =
  | 'Ace'
  | 'Two'
  | 'Three'
  | 'Four'
  | 'Five'
  | 'Six'
  | 'Seven'
  | 'Eight'
  | 'Nine'
  | 'Ten'
  | 'Page'
  | 'Knight'
  | 'Queen'
  | 'King';

export interface CardSymbol {
  name: string;
  meaning: string;
}

export interface UprightMeaning {
  keyPoints: string[];
  love: string;
  careerStudy: string;
  finance: string;
  personalGrowth: string;
  additionalMeaning: string | null;
}

export interface ReversedMeaning {
  keyPoints: string[];
  coreIssue: string;
  adjustment: string | null;
  additionalMeaning: string | null;
}

export interface TarotCard {
  id: string;
  slug: string;

  nameEn: string;
  nameVi: string;
  displayName: string;

  number: number;
  romanNumeral: string | null;
  rank: Rank | null;

  arcana: Arcana;
  suit: Suit | null;

  image: string;
  imageAlt: string;
  imageCredit: string;
  imageLicense: string;

  overview: string;
  symbols: CardSymbol[];
  upright: UprightMeaning;
  reversed: ReversedMeaning;

  lesson: string;
  reflectionQuestions: string[];
  shortMessage: string;
  keywords: string[];

  /** Từ khóa cô đọng lấy từ bảng tra cứu nhanh của tài liệu nguồn. */
  quickKeywords: string[];
  reversedKeywords: string[];

  element: string | null;
  planet: string | null;
  zodiac: string | null;

  sourceReferences: string[];
}

export type LearningStatus = 'not_started' | 'learning' | 'reviewing' | 'mastered';

export interface UserCardProgress {
  cardId: string;
  learningStatus: LearningStatus;
  /** 0–5, theo thang chất lượng của SM-2. */
  memoryLevel: number;
  favorite: boolean;
  reviewCount: number;
  correctCount: number;
  incorrectCount: number;
  lastReviewed: string | null;
  nextReview: string | null;
  totalStudySeconds: number;
  /** Trường nội bộ của SM-2. */
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface JournalEntry {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CardNotes {
  cardId: string;
  personalNotes: string;
  experience: string;
  interpretation: string;
  journalEntries: JournalEntry[];
}

export interface Collection {
  id: string;
  name: string;
  cardIds: string[];
  createdAt: string;
}

export type Grade = 'again' | 'hard' | 'good' | 'mastered';

export interface QuizAttempt {
  id: string;
  date: string;
  mode: QuizMode;
  total: number;
  correct: number;
  cardIds: string[];
  wrongCardIds: string[];
  durationSeconds: number;
}

export type QuizMode =
  | 'image-to-name'
  | 'name-to-image'
  | 'pick-keyword'
  | 'pick-meaning'
  | 'upright-vs-reversed'
  | 'pick-symbol'
  | 'match-en-vi';

export interface StudyDay {
  /** YYYY-MM-DD theo giờ địa phương. */
  date: string;
  seconds: number;
  cardsStudied: number;
  reviews: number;
  xp: number;
}

export interface Achievement {
  id: string;
  unlockedAt: string;
}

export interface Settings {
  dailyGoalCards: number;
  weeklyGoalCards: number;
  hideNamesInFlashcards: boolean;
  reduceMotion: boolean;
  notificationsEnabled: boolean;
  reviewReminderHour: number;
}

export interface UserState {
  schemaVersion: number;
  progress: Record<string, UserCardProgress>;
  notes: Record<string, CardNotes>;
  collections: Collection[];
  quizAttempts: QuizAttempt[];
  studyDays: Record<string, StudyDay>;
  achievements: Achievement[];
  settings: Settings;
  xp: number;
  lastOpenedCardId: string | null;
  dailyCard: { date: string; cardId: string; reversed: boolean } | null;
  grantedXpKeys: string[];
}
