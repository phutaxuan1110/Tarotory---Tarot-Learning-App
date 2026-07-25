# Tarot 78 — Học bài Rider–Waite–Smith

Ứng dụng web **dành riêng cho điện thoại** (PWA) để học, ghi nhớ và ôn tập đầy đủ
**78 lá Tarot Rider–Waite–Smith**. Không có backend, không cần đăng nhập: toàn bộ
tiến độ, ghi chú và bộ sưu tập được lưu trên chính thiết bị.

React + TypeScript + Vite + Tailwind CSS + Framer Motion + Zustand + Recharts,
đóng gói PWA bằng `vite-plugin-pwa`. Deploy trực tiếp lên Vercel.

---

## 1. Chạy nhanh

```bash
npm install
npm run dev        # mở http://localhost:5173
```

Ứng dụng chỉ thiết kế cho khổ điện thoại. Khi mở trên desktop, nội dung hiển thị
trong một khung căn giữa rộng tối đa 480px. Để xem đúng, bật DevTools → Device
Toolbar và chọn một thiết bị như iPhone 14.

Các lệnh khác:

```bash
npm run build      # tsc --noEmit && vite build  → dist/
npm run preview    # xem thử bản production
npm run test       # 72 test (vitest)
npm run lint       # eslint, không cho phép warning
npm run typecheck  # chỉ kiểm tra type
npm run extract    # sinh lại src/data/cards.json từ scripts/source.md
```

---

## 2. Nguồn dữ liệu

### Nội dung 78 lá

Nội dung được **trích xuất tự động** từ tài liệu nguồn, không có lá nào viết tay
hay bịa thêm.

- Tài liệu nguồn: `scripts/source.md` (cẩm nang 78 lá, đúc kết từ A. E. Waite,
  *The Pictorial Key to the Tarot*, 1911).
- Bộ trích xuất: `scripts/extract-cards.mjs` → `src/data/cards.json`
  (~425 KB nội dung thật).

Mỗi lá gồm: tổng quan, danh sách biểu tượng (tên + ý nghĩa tách riêng), ý nghĩa
xuôi (các ý chính + tình cảm + công việc và học tập + tài chính + phát triển bản
thân), ý nghĩa đảo (các ý chính + vấn đề cốt lõi + hướng điều chỉnh), bài học,
câu hỏi tự suy ngẫm, thông điệp ngắn, từ khóa, từ khóa cô đọng cho cả hai chiều,
và nguồn tham khảo theo số trang trong sách.

Script sẽ **thoát với lỗi** nếu bộ dữ liệu không đạt: thiếu lá, sai số lượng Ẩn
Chính, sai số lá trong một bộ, hoặc thiếu trường bắt buộc.

`element`, `planet` và `zodiac` được để `null` vì **tài liệu nguồn không cung cấp
dữ liệu chiêm tinh**. Ứng dụng không tự thêm những thông tin này; trường tương ứng
trong phần tìm kiếm chỉ hiện ra khi dữ liệu thật sự có giá trị.

### Ảnh 78 lá

Ảnh lấy từ bộ in Rider–Waite–Smith do **Pamela Colman Smith** vẽ (bản in 1909),
thuộc **public domain tại Hoa Kỳ**. Không dùng ảnh của các bộ Tarot hiện đại có
bản quyền, không dùng ảnh do AI sinh ra, và không có placeholder chung cho nhiều lá.

- Ảnh đầy đủ: `src/assets/cards/<slug>.webp` (250×429)
- Thumbnail cho lưới thư viện: `src/assets/cards/thumbs/<slug>.webp` (140×240)
- Manifest ánh xạ: `src/data/imageManifest.ts` (dựng bằng `import.meta.glob`,
  nên ảnh luôn đi qua bundler, không hotlink ra ngoài)

Ảnh đã được commit sẵn, nên `npm install && npm run build` **không cần** chạy lại
pipeline ảnh. Nếu muốn tái lập:

```bash
pip install pymupdf pillow
python scripts/extract-images.py path/to/Printable-Tarot-Cards-Rider-Waite-Full-Deck.pdf
```

Ghi chú về việc gán tên: file PDF có 13 trang, mỗi trang 6 ảnh xếp lưới 2×3. Nhiều
lá số của bộ Ẩn Phụ **không in tên** trên ảnh (chỉ có số La Mã) nên không nhận dạng
được bằng OCR. Bảng `GRID` trong script được lập bằng cách đối chiếu từng ô lưới với
từng lá và đã kiểm tra lại bằng mắt qua contact sheet có dán nhãn.

---

## 3. Tính năng

**Trang chủ** — Lá bài của ngày (cố định theo ngày, tải lại trang không đổi lá),
điều thú vị hôm nay (trích nguyên văn từ nội dung một lá), chuỗi ngày học, mục tiêu
ngày, số lá cần ôn, tiến độ tổng thể, tiếp tục học, thành tựu gần nhất.

**Thư viện** — Đủ 78 lá ở dạng lưới hoặc danh sách. Tìm theo tên và từ khóa; lọc
theo Ẩn Chính / Ẩn Phụ, theo bộ, theo trạng thái học, lá yêu thích, lá cần ôn; sắp
xếp theo thứ tự bộ bài, tên, hoặc mức ghi nhớ.

**Chi tiết lá** — Toàn bộ nội dung từ tài liệu nguồn, chuyển giữa lá xuôi và lá đảo
bằng segmented control hoặc nút xoay (ảnh xoay 180° bằng CSS kèm chuyển động), tiến
độ ghi nhớ và lịch sử ôn, ghi chú cá nhân, bộ sưu tập, nguồn tham khảo.

**Học** — Chọn phạm vi (Ẩn Chính, Ẩn Phụ, từng bộ, chưa học, còn yếu, cần ôn, yêu
thích, một bộ sưu tập, hoặc cả 78 lá) rồi vào phiên học, flashcard, hoặc quiz.

**Flashcard** — Chạm để lật, quẹt ngang để chuyển thẻ, trộn thẻ, ẩn tên, toàn màn
hình, tự đánh giá bốn mức.

**Quiz** — 7 dạng: nhìn hình đoán tên, nhìn tên chọn hình, chọn từ khóa, chọn ý
nghĩa, phân biệt xuôi và đảo, chọn biểu tượng, ghép tên Anh–Việt. Câu hỏi và phương
án **chỉ sinh từ dữ liệu đã trích xuất**. Có giải thích đáp án, lưu độ chính xác và
ghi nhận lá còn yếu.

**Ôn tập** — Lịch giãn cách theo **SM-2** với bốn mức Làm lại / Khó / Tốt / Thành
thạo. Badge số lá đến hạn trên bottom navigation, dự báo 7 ngày tới, và thông báo
trình duyệt **chỉ sau khi người dùng chủ động cấp quyền**.

**Ghi chú và bộ sưu tập** — Ghi chú cá nhân, trải nghiệm, cách diễn giải (tự lưu,
có chỉ báo "Đã lưu"), nhật ký nhiều mục có sửa và xóa kèm xác nhận. Lá yêu thích và
bộ sưu tập tự tạo; **không có lá nào được thêm vào bộ sưu tập tự động**.

**Tìm kiếm** — Không phân biệt chữ hoa và **không phân biệt dấu tiếng Việt** (gõ
`nu tu te` tìm ra *The High Priestess – Nữ Tư Tế*). Tìm theo tên, ý nghĩa, từ khóa,
biểu tượng, bài học, thông điệp, nhóm, bộ. Kết quả có highlight từ khớp.

**Tiến độ** — Số lá đã học và thành thạo, độ chính xác khi ôn và khi quiz, lá còn
yếu, lá đã nắm chắc, lá ôn nhiều nhất, lịch học 12 tuần, tổng thời gian, chuỗi ngày,
tiến độ Ẩn Chính và từng bộ, XP, cấp độ, mục tiêu ngày và tuần, thành tựu, confetti
khi đạt mốc lớn. **XP không được cộng lặp khi tải lại trang** (mỗi mốc có một khóa
duy nhất trong `grantedXpKeys`).

---

## 4. Dữ liệu người dùng

Dữ liệu Tarot gốc là chỉ đọc. Tiến độ, ghi chú và bộ sưu tập nằm trong cấu trúc
riêng (`UserCardProgress`, `CardNotes`, `Collection`), lưu bằng `localStorage` dưới
khóa `tarot78:user`.

- Schema có số phiên bản và cơ chế migrate (`src/services/storage.ts`).
- Nếu dữ liệu cục bộ bị hỏng, bản hỏng được giữ lại dưới khóa `tarot78:user:broken`
  rồi ứng dụng khởi tạo lại từ mặc định, thay vì hiện màn hình trắng.
- Cài đặt cho phép **xuất và nhập bản sao lưu JSON** (file nhập được kiểm tra trước
  khi ghi đè) và **xóa tiến độ có xác nhận**.
- `localStorage` bị chặn ở một số chế độ riêng tư; mọi truy cập đều đi qua
  `safeStorage()` nên ứng dụng vẫn chạy, chỉ là không lưu được.

Trang Cài đặt còn có nút **Chạy kiểm tra** để đối chiếu ngay trên thiết bị: đủ 78
lá, đúng 22 Ẩn Chính, 14 lá mỗi bộ, không trùng ID hay slug, mỗi lá có đúng một ảnh.

---

## 5. Mobile và PWA

- Tối ưu cho khổ 320–480px, portrait là hướng chính, landscape vẫn dùng được.
- Bottom navigation cố định 5 mục; header gọn và sticky.
- Tap target tối thiểu 44×44px, không có tính năng chỉ hoạt động khi hover.
- Xử lý safe area bằng `env(safe-area-inset-*)`; lề nội dung dùng
  `max(1rem, env(safe-area-inset-left))` nên không bị mất padding trên iPhone.
- Bottom navigation và các nút cố định luôn nằm trên safe area.
- Bottom sheet thay cho modal lớn; nội dung dài dùng accordion.
- Quẹt ngang trong flashcard; chuyển động tôn trọng `prefers-reduced-motion` và cả
  tùy chọn "Giảm chuyển động" trong Cài đặt.
- Input dùng cỡ chữ 16px để iOS không tự zoom.
- Ảnh có `loading="lazy"`, kích thước khai báo sẵn, alt gồm cả tên tiếng Anh và
  tiếng Việt, và có UI dự phòng khi tải lỗi.

PWA: `manifest.webmanifest` sinh tự động, icon 192/512, maskable icon (nội dung nằm
trong safe zone), apple touch icon, meta tag cho iOS và Android, service worker
precache toàn bộ nội dung và 78 ảnh nên **đọc được khi mất mạng**.

Chiến lược cập nhật là `registerType: 'prompt'`: mỗi lần deploy sinh service worker
mới, ứng dụng hiện một dải "Đã có bản cập nhật mới" với nút **Tải lại**, nên người
dùng không bị kẹt ở bản cũ trong cache.

---

## 6. Đưa lên GitHub và deploy Vercel

```bash
git init
git add .
git commit -m "Tarot 78 - ung dung PWA hoc 78 la Rider-Waite-Smith"
git branch -M main
git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
git push -u origin main
```

Sau đó trên Vercel:

1. **Add New… → Project**, chọn repository vừa push.
2. Framework Preset: **Vite** (Vercel thường tự nhận đúng).
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Install Command: để mặc định (`npm install`).
6. Không cần khai báo environment variable nào.
7. Bấm **Deploy**.

`vercel.json` đã có sẵn rewrite để refresh trực tiếp ở `/library`, `/learn`,
`/review`… **không bị 404** với `BrowserRouter`. Rewrite loại trừ `/assets/` để
ảnh và JS vẫn được trả về đúng, kèm header cache dài cho asset và `no-cache` cho
`sw.js`.

Kiểm tra PWA sau khi deploy:

- **iPhone (Safari):** mở URL production → nút Share → *Add to Home Screen*. Mở từ
  màn hình chính, ứng dụng chạy standalone, không có thanh địa chỉ.
- **Android (Chrome):** mở URL → menu → *Install app* / *Add to Home screen*.
- Bật chế độ máy bay rồi mở lại: nội dung 78 lá, ảnh, ghi chú và tiến độ vẫn đọc được.

> Repository này chưa được deploy sẵn. Chỉ khi bạn hoàn thành các bước trên thì mới
> có URL production hoạt động.

---

## 7. Kiểm thử

```bash
npm install
npm run build
npm run test
npm run lint
```

72 test trong `tests/`:

| File | Nội dung kiểm tra |
| --- | --- |
| `deck.test.ts` | Đủ 78 lá, 22 Ẩn Chính số 0–21, 14 lá mỗi bộ, không trùng ID/slug, không thiếu trường, không có nội dung mẫu, 78 ảnh riêng biệt khớp đúng, không tự thêm dữ liệu chiêm tinh |
| `srs.test.ts` | SM-2: đặt lại chuỗi khi "Làm lại", khoảng cách tăng dần, "Khó" ngắn hơn "Tốt", chuyển sang thành thạo, ease factor trong khoảng 1.3–2.8, lá đến hạn |
| `search.test.ts` | Bỏ dấu tiếng Việt, không phân biệt hoa thường, ưu tiên khớp tên, lọc theo trường, highlight đúng đoạn |
| `quiz.test.ts` | Mỗi câu đúng một đáp án, không trùng phương án, không lặp câu, mọi phương án là lá thật |
| `storage.test.ts` | Lưu và đọc lại, migrate từ v1, chịu được trường sai kiểu, phục hồi khi dữ liệu hỏng, xuất/nhập sao lưu |
| `daily.test.ts` | Lá của ngày cố định theo ngày, điều thú vị trích nguyên văn, tiện ích ngày tháng theo giờ địa phương |
| `render.test.tsx` | Render toàn bộ 14 trang trong jsdom không lỗi console, thư viện hiện đủ 78 lá, slug sai thì chuyển hướng thay vì trắng màn, bottom navigation có 5 mục |

Nên xem lại bằng mắt ở các khổ: 320×568, 360×800, 375×812, 390×844, 393×852,
414×896, 430×932.

---

## 8. Cấu trúc

```text
scripts/
  source.md              tài liệu nguồn 78 lá
  extract-cards.mjs       trích nội dung → src/data/cards.json
  extract-images.py       pipeline ảnh chạy một lần (đã commit sẵn kết quả)
src/
  assets/cards/          78 ảnh WebP + thumbs/
  components/            cards, dashboard, flashcards, quiz, review,
                         notes, collections, statistics, layout, ui
  data/                  cards.json, cards.ts (+ validateDeck), imageManifest.ts
  hooks/                 useReducedMotion, useSwipe, useStudyTimer,
                         usePwaUpdate, useNotifications
  pages/                 14 trang
  services/              srs, quiz, search, statistics, storage,
                         backup, daily, achievements
  store/                 useAppStore (Zustand)
  types/                 TarotCard, UserCardProgress, CardNotes…
  styles/                index.css (design token, safe area, reduced motion)
tests/                   7 file test
```

Dữ liệu Tarot, image manifest, tiến độ người dùng, ghi chú, spaced repetition,
quiz, thống kê, storage và UI component nằm ở các module tách biệt.

---

## 9. Lưu ý về nội dung

Tarot ở đây được hiểu như một công cụ tự suy ngẫm, **không phải phương tiện dự đoán
tương lai**. Chính Waite cũng dè dặt với lối xem bài vụn vặt. Với các vấn đề sức
khỏe thể chất hay tinh thần, pháp lý, tài chính hoặc các quyết định quan trọng của
đời sống, hãy tìm đến người có chuyên môn phù hợp.

Nội dung: đúc kết từ A. E. Waite, *The Pictorial Key to the Tarot* (1911), dựa trên
bản *The Key to the Tarot* (1910).
Ảnh: Pamela Colman Smith, bộ Rider–Waite–Smith bản in 1909, public domain tại Hoa Kỳ.
