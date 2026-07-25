import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, MobileShell } from '@/components/layout';
import { Confetti } from '@/components/ui/Confetti';
import { Button, Skeleton } from '@/components/ui';
import { ToastProvider, useToast } from '@/components/ui/Overlays';
import { usePwaUpdate } from '@/hooks/usePwaUpdate';
import { useAppStore } from '@/store/useAppStore';

import HomePage from '@/pages/HomePage';
import LibraryPage from '@/pages/LibraryPage';
import CardDetailPage from '@/pages/CardDetailPage';
import LearnPage from '@/pages/LearnPage';
import ReviewPage from '@/pages/ReviewPage';
import NotFoundPage from '@/pages/NotFoundPage';

// Các trang ít dùng hơn được tách chunk để lần tải đầu nhẹ hơn.
const LearnSessionPage = lazy(() => import('@/pages/LearnSessionPage'));
const FlashcardPage = lazy(() => import('@/pages/FlashcardPage'));
const QuizPage = lazy(() => import('@/pages/QuizPage'));
const ProgressPage = lazy(() => import('@/pages/ProgressPage'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const CollectionsPage = lazy(() => import('@/pages/CollectionsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage'));

function RouteFallback() {
  return (
    <div className="flex flex-col gap-3 px-gutter pad-for-nav pt-6">
      <Skeleton className="h-6 w-2/5" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

/** Cuộn lên đầu khi chuyển trang, giống cảm giác điều hướng của ứng dụng gốc. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

/** Hiện thông báo khi có thành tựu mới, kèm confetti cho các mốc lớn. */
function CelebrationLayer() {
  const toast = useToast();
  const celebrations = useAppStore((s) => s.celebrations);
  const dismissCelebration = useAppStore((s) => s.dismissCelebration);

  const current = celebrations[0];

  useEffect(() => {
    if (!current) return undefined;
    toast.show(`Thành tựu mới: ${current.name}`, 'success');
    const timer = window.setTimeout(() => dismissCelebration(current.id), 2800);
    return () => window.clearTimeout(timer);
  }, [current, toast, dismissCelebration]);

  return <Confetti active={Boolean(current?.confetti)} />;
}

function UpdateBanner() {
  const { needRefresh, update, dismiss } = usePwaUpdate();
  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="above-app-nav fixed inset-x-0 z-[65] mx-auto flex max-w-[480px] items-center gap-2 px-4"
    >
      <div className="glass flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 shadow-card">
        <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-ivory">
          Đã có bản cập nhật mới.
        </p>
        <Button size="sm" variant="gold" onClick={update}>
          Tải lại
        </Button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Để sau"
          className="tap shrink-0 px-1 text-2xs text-muted"
        >
          Để sau
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const hydrate = useAppStore((s) => s.hydrate);
  const hydrated = useAppStore((s) => s.hydrated);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <ToastProvider>
      <MobileShell>
        <ScrollToTop />
        {hydrated ? (
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/card/:slug" element={<CardDetailPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/session" element={<LearnSessionPage />} />
              <Route path="/flashcards" element={<FlashcardPage />} />
              <Route path="/quiz" element={<QuizPage />} />
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        ) : (
          <RouteFallback />
        )}
      </MobileShell>
      <BottomNav />
      <UpdateBanner />
      <CelebrationLayer />
    </ToastProvider>
  );
}
