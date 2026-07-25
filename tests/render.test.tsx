import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Overlays';
import App from '@/App';

import HomePage from '@/pages/HomePage';
import LibraryPage from '@/pages/LibraryPage';
import CardDetailPage from '@/pages/CardDetailPage';
import LearnPage from '@/pages/LearnPage';
import LearnSessionPage from '@/pages/LearnSessionPage';
import FlashcardPage from '@/pages/FlashcardPage';
import QuizPage from '@/pages/QuizPage';
import ReviewPage from '@/pages/ReviewPage';
import ProgressPage from '@/pages/ProgressPage';
import SearchPage from '@/pages/SearchPage';
import CollectionsPage from '@/pages/CollectionsPage';
import SettingsPage from '@/pages/SettingsPage';
import AchievementsPage from '@/pages/AchievementsPage';
import NotFoundPage from '@/pages/NotFoundPage';

function mount(ui: React.ReactNode, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  );
}

const SIMPLE_PAGES: Array<[string, React.ReactNode, string]> = [
  ['Trang chủ', <HomePage key="h" />, 'Lá bài của ngày'],
  ['Thư viện', <LibraryPage key="l" />, 'Thư viện'],
  ['Học', <LearnPage key="le" />, 'Phạm vi học'],
  ['Ôn tập', <ReviewPage key="r" />, 'Đến hạn hôm nay'],
  ['Tiến độ', <ProgressPage key="p" />, 'Tiến độ theo nhóm'],
  ['Tìm kiếm', <SearchPage key="s" />, 'Nhập từ khóa để tìm'],
  ['Bộ sưu tập', <CollectionsPage key="c" />, 'Lá yêu thích'],
  ['Cài đặt', <SettingsPage key="se" />, 'Sao lưu và khôi phục'],
  ['Thành tựu', <AchievementsPage key="a" />, 'Lá đầu tiên'],
  ['Không tìm thấy', <NotFoundPage key="n" />, 'không tồn tại'],
];

describe('render các trang không lỗi', () => {
  for (const [name, element, expectedText] of SIMPLE_PAGES) {
    it(`hiển thị được trang ${name}`, () => {
      const errors: unknown[] = [];
      const spy = vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args));
      mount(element);
      expect(screen.getAllByText(new RegExp(expectedText, 'i')).length).toBeGreaterThan(0);
      expect(errors).toEqual([]);
      spy.mockRestore();
    });
  }

  it('trang chi tiết lá bài hiển thị đủ các phần nội dung', () => {
    mount(
      <Routes>
        <Route path="/card/:slug" element={<CardDetailPage />} />
      </Routes>,
      '/card/the-fool',
    );

    expect(screen.getByRole('heading', { level: 1, name: /The Fool/ })).toBeTruthy();
    for (const section of [
      'Tổng quan',
      'Các biểu tượng chính',
      'Bài học của lá bài',
      'Câu hỏi tự suy ngẫm',
      'Thông điệp ngắn gọn',
      'Tiến độ ghi nhớ',
      'Nguồn tham khảo',
      'Ghi chú cá nhân',
      'Tình cảm',
      'Công việc và học tập',
      'Tài chính',
      'Phát triển bản thân',
    ]) {
      expect(screen.getAllByText(section).length, section).toBeGreaterThan(0);
    }
    // Ảnh có alt gồm cả tên tiếng Anh và tiếng Việt.
    expect(screen.getByAltText(/The Fool – Gã Khờ/)).toBeTruthy();
  });

  it('slug không tồn tại thì chuyển về thư viện thay vì màn hình trắng', () => {
    mount(
      <Routes>
        <Route path="/card/:slug" element={<CardDetailPage />} />
        <Route path="/library" element={<LibraryPage />} />
      </Routes>,
      '/card/khong-co-la-nay',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Thư viện' })).toBeTruthy();
  });

  it('thư viện hiển thị đủ 78 lá', () => {
    mount(<LibraryPage />);
    expect(screen.getByText('78 trong 78 lá')).toBeTruthy();
    const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/card/'));
    expect(links).toHaveLength(78);
  });

  it('phiên học chạy được với phạm vi Ẩn Chính', () => {
    mount(<LearnSessionPage />, '/learn/session?scope=major');
    expect(screen.getByText(/1 \/ 22/)).toBeTruthy();
  });

  it('flashcard mở được và có thể lật thẻ', () => {
    mount(<FlashcardPage />, '/flashcards?scope=major');
    expect(screen.getByRole('button', { name: /Lật thẻ/ })).toBeTruthy();
  });

  it('quiz tạo được đề và hiện phương án', () => {
    mount(<QuizPage />, '/quiz?scope=major');
    expect(screen.getByText('Dạng câu hỏi')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bắt đầu làm bài' })).toBeTruthy();
  });

  it('App gắn được bottom navigation với 5 mục', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(within(nav).getAllByRole('link')).toHaveLength(5);
  });
});
