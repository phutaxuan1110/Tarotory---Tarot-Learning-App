import { create } from 'zustand';
import type {
  CardNotes,
  Collection,
  Grade,
  JournalEntry,
  QuizAttempt,
  Settings,
  UserCardProgress,
  UserState,
} from '@/types';
import { DEFAULT_STATE, loadState, saveState, clearState } from '@/services/storage';
import { applyGrade, createProgress } from '@/services/srs';
import { evaluateAchievements, type AchievementDef } from '@/services/achievements';
import { drawDailyCard } from '@/services/daily';
import { createId, localDateKey } from '@/utils';

const XP_REWARDS = {
  review: 10,
  quizCorrect: 6,
  cardLearned: 20,
  cardMastered: 60,
} as const;

export interface PendingCelebration {
  id: string;
  name: string;
  description: string;
  confetti: boolean;
}

interface AppStore extends UserState {
  hydrated: boolean;
  celebrations: PendingCelebration[];

  hydrate: () => void;

  progressFor: (cardId: string) => UserCardProgress;
  notesFor: (cardId: string) => CardNotes;

  gradeCard: (cardId: string, grade: Grade) => void;
  markLearned: (cardId: string) => void;
  toggleFavorite: (cardId: string) => void;
  logStudyTime: (cardId: string, seconds: number) => void;
  setLastOpenedCard: (cardId: string) => void;

  saveNotes: (cardId: string, patch: Partial<Omit<CardNotes, 'cardId' | 'journalEntries'>>) => void;
  addJournalEntry: (cardId: string, content: string) => void;
  updateJournalEntry: (cardId: string, entryId: string, content: string) => void;
  deleteJournalEntry: (cardId: string, entryId: string) => void;

  createCollection: (name: string) => Collection;
  renameCollection: (id: string, name: string) => void;
  deleteCollection: (id: string) => void;
  toggleCardInCollection: (collectionId: string, cardId: string) => void;

  recordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'date'>) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  ensureDailyCard: () => void;
  dismissCelebration: (id: string) => void;

  replaceState: (next: UserState) => void;
  resetProgress: () => void;
}

/** Mọi thay đổi đi qua đây để dữ liệu luôn được ghi xuống localStorage. */
function persist(state: UserState): UserState {
  saveState(state);
  return state;
}

function pickUserState(store: AppStore): UserState {
  return {
    schemaVersion: store.schemaVersion,
    progress: store.progress,
    notes: store.notes,
    collections: store.collections,
    quizAttempts: store.quizAttempts,
    studyDays: store.studyDays,
    achievements: store.achievements,
    settings: store.settings,
    xp: store.xp,
    lastOpenedCardId: store.lastOpenedCardId,
    dailyCard: store.dailyCard,
    grantedXpKeys: store.grantedXpKeys,
  };
}

/**
 * Cấp XP một lần cho mỗi mốc có khóa duy nhất (ví dụ "mastered:the-fool").
 * Nhờ vậy tải lại trang không cộng XP lặp lại.
 */
function grantOnce(state: UserState, key: string, amount: number): UserState {
  if (state.grantedXpKeys.includes(key)) return state;
  return { ...state, xp: state.xp + amount, grantedXpKeys: [...state.grantedXpKeys, key] };
}

function touchDay(state: UserState, patch: { seconds?: number; cards?: number; reviews?: number; xp?: number }): UserState {
  const key = localDateKey();
  const existing = state.studyDays[key] ?? {
    date: key,
    seconds: 0,
    cardsStudied: 0,
    reviews: 0,
    xp: 0,
  };
  return {
    ...state,
    studyDays: {
      ...state.studyDays,
      [key]: {
        ...existing,
        seconds: existing.seconds + (patch.seconds ?? 0),
        cardsStudied: existing.cardsStudied + (patch.cards ?? 0),
        reviews: existing.reviews + (patch.reviews ?? 0),
        xp: existing.xp + (patch.xp ?? 0),
      },
    },
  };
}

function withAchievements(
  state: UserState,
): { state: UserState; celebrations: PendingCelebration[] } {
  const unlocked: AchievementDef[] = evaluateAchievements(state);
  if (!unlocked.length) return { state, celebrations: [] };
  const now = new Date().toISOString();
  return {
    state: {
      ...state,
      achievements: [
        ...state.achievements,
        ...unlocked.map((a) => ({ id: a.id, unlockedAt: now })),
      ],
    },
    celebrations: unlocked.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      confetti: a.celebrate,
    })),
  };
}

export const useAppStore = create<AppStore>((set, get) => ({
  ...DEFAULT_STATE,
  hydrated: false,
  celebrations: [],

  hydrate: () => {
    const loaded = loadState();
    set({ ...loaded, hydrated: true });
    get().ensureDailyCard();
  },

  progressFor: (cardId) => get().progress[cardId] ?? createProgress(cardId),

  notesFor: (cardId) =>
    get().notes[cardId] ?? {
      cardId,
      personalNotes: '',
      experience: '',
      interpretation: '',
      journalEntries: [],
    },

  gradeCard: (cardId, grade) => {
    const store = get();
    const before = store.progressFor(cardId);
    const after = applyGrade(before, grade);

    let next: UserState = {
      ...pickUserState(store),
      progress: { ...store.progress, [cardId]: after },
    };
    next = touchDay(next, { reviews: 1, xp: XP_REWARDS.review });
    next = { ...next, xp: next.xp + XP_REWARDS.review };

    if (before.learningStatus === 'not_started') {
      next = grantOnce(next, `learned:${cardId}`, XP_REWARDS.cardLearned);
      next = touchDay(next, { cards: 1 });
    }
    if (after.learningStatus === 'mastered') {
      next = grantOnce(next, `mastered:${cardId}`, XP_REWARDS.cardMastered);
    }

    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  markLearned: (cardId) => {
    const store = get();
    const before = store.progressFor(cardId);
    if (before.learningStatus !== 'not_started') return;

    const after: UserCardProgress = {
      ...before,
      learningStatus: 'learning',
      lastReviewed: new Date().toISOString(),
      nextReview: new Date(Date.now() + 86_400_000).toISOString(),
      intervalDays: 1,
      repetitions: 1,
      memoryLevel: Math.max(before.memoryLevel, 1),
    };

    let next: UserState = {
      ...pickUserState(store),
      progress: { ...store.progress, [cardId]: after },
    };
    next = grantOnce(next, `learned:${cardId}`, XP_REWARDS.cardLearned);
    next = touchDay(next, { cards: 1 });

    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  toggleFavorite: (cardId) => {
    const store = get();
    const current = store.progressFor(cardId);
    const next: UserState = {
      ...pickUserState(store),
      progress: {
        ...store.progress,
        [cardId]: { ...current, favorite: !current.favorite },
      },
    };
    set(persist(next));
  },

  logStudyTime: (cardId, seconds) => {
    if (seconds <= 0) return;
    const store = get();
    const current = store.progressFor(cardId);
    let next: UserState = {
      ...pickUserState(store),
      progress: {
        ...store.progress,
        [cardId]: { ...current, totalStudySeconds: current.totalStudySeconds + seconds },
      },
    };
    next = touchDay(next, { seconds });
    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  setLastOpenedCard: (cardId) => {
    const store = get();
    if (store.lastOpenedCardId === cardId) return;
    set(persist({ ...pickUserState(store), lastOpenedCardId: cardId }));
  },

  saveNotes: (cardId, patch) => {
    const store = get();
    const current = store.notesFor(cardId);
    const next: UserState = {
      ...pickUserState(store),
      notes: { ...store.notes, [cardId]: { ...current, ...patch } },
    };
    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  addJournalEntry: (cardId, content) => {
    const store = get();
    const current = store.notesFor(cardId);
    const now = new Date().toISOString();
    const entry: JournalEntry = { id: createId('entry'), content, createdAt: now, updatedAt: now };
    const next: UserState = {
      ...pickUserState(store),
      notes: {
        ...store.notes,
        [cardId]: { ...current, journalEntries: [entry, ...current.journalEntries] },
      },
    };
    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  updateJournalEntry: (cardId, entryId, content) => {
    const store = get();
    const current = store.notesFor(cardId);
    const next: UserState = {
      ...pickUserState(store),
      notes: {
        ...store.notes,
        [cardId]: {
          ...current,
          journalEntries: current.journalEntries.map((e) =>
            e.id === entryId ? { ...e, content, updatedAt: new Date().toISOString() } : e,
          ),
        },
      },
    };
    set(persist(next));
  },

  deleteJournalEntry: (cardId, entryId) => {
    const store = get();
    const current = store.notesFor(cardId);
    const next: UserState = {
      ...pickUserState(store),
      notes: {
        ...store.notes,
        [cardId]: {
          ...current,
          journalEntries: current.journalEntries.filter((e) => e.id !== entryId),
        },
      },
    };
    set(persist(next));
  },

  createCollection: (name) => {
    const store = get();
    const collection: Collection = {
      id: createId('col'),
      name,
      cardIds: [],
      createdAt: new Date().toISOString(),
    };
    set(persist({ ...pickUserState(store), collections: [...store.collections, collection] }));
    return collection;
  },

  renameCollection: (id, name) => {
    const store = get();
    set(
      persist({
        ...pickUserState(store),
        collections: store.collections.map((c) => (c.id === id ? { ...c, name } : c)),
      }),
    );
  },

  deleteCollection: (id) => {
    const store = get();
    set(
      persist({
        ...pickUserState(store),
        collections: store.collections.filter((c) => c.id !== id),
      }),
    );
  },

  toggleCardInCollection: (collectionId, cardId) => {
    const store = get();
    set(
      persist({
        ...pickUserState(store),
        collections: store.collections.map((c) =>
          c.id !== collectionId
            ? c
            : {
                ...c,
                cardIds: c.cardIds.includes(cardId)
                  ? c.cardIds.filter((id) => id !== cardId)
                  : [...c.cardIds, cardId],
              },
        ),
      }),
    );
  },

  recordQuizAttempt: (attempt) => {
    const store = get();
    const full: QuizAttempt = { ...attempt, id: createId('quiz'), date: new Date().toISOString() };
    let next: UserState = {
      ...pickUserState(store),
      quizAttempts: [...store.quizAttempts, full].slice(-200),
    };
    const gained = full.correct * XP_REWARDS.quizCorrect;
    next = { ...next, xp: next.xp + gained };
    next = touchDay(next, { xp: gained, seconds: full.durationSeconds });

    const result = withAchievements(next);
    set({
      ...persist(result.state),
      celebrations: [...store.celebrations, ...result.celebrations],
    });
  },

  updateSettings: (patch) => {
    const store = get();
    set(persist({ ...pickUserState(store), settings: { ...store.settings, ...patch } }));
  },

  ensureDailyCard: () => {
    const store = get();
    const today = localDateKey();
    if (store.dailyCard?.date === today) return;
    const draw = drawDailyCard();
    set(
      persist({
        ...pickUserState(store),
        dailyCard: { date: draw.date, cardId: draw.card.id, reversed: draw.reversed },
      }),
    );
  },

  dismissCelebration: (id) => {
    set({ celebrations: get().celebrations.filter((c) => c.id !== id) });
  },

  replaceState: (nextState) => {
    set({ ...persist(nextState), celebrations: [] });
  },

  resetProgress: () => {
    clearState();
    set({ ...DEFAULT_STATE, hydrated: true, celebrations: [] });
    get().ensureDailyCard();
  },
}));
