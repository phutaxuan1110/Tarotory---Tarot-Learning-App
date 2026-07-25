#!/usr/bin/env python3
"""
Pipeline ảnh (chạy một lần) — trích 78 ảnh lá bài từ file PDF nguồn.

Kết quả đã được commit sẵn vào src/assets/cards, nên `npm install && npm run build`
KHÔNG cần chạy script này. Script chỉ để tái lập lại bộ ảnh khi cần.

Cách dùng:
    pip install pymupdf pillow
    python scripts/extract-images.py path/to/Printable-Tarot-Cards-Rider-Waite-Full-Deck.pdf

Về nguồn ảnh:
    Bộ Rider–Waite–Smith do Pamela Colman Smith vẽ, bản in 1909, thuộc public
    domain tại Hoa Kỳ. Không dùng ảnh của các bộ Tarot hiện đại có bản quyền và
    không dùng ảnh do AI sinh ra.

Về cách gán tên:
    File PDF gồm 13 trang, mỗi trang có 6 ảnh nhúng xếp thành lưới 2 hàng x 3 cột.
    Nhiều lá số của bộ Ẩn Phụ không in tên trên ảnh (chỉ có số La Mã), nên không
    thể nhận dạng bằng OCR. Bảng GRID dưới đây được lập bằng cách đối chiếu trực
    tiếp từng ô trong lưới với từng lá, và đã được kiểm tra lại bằng mắt qua các
    contact sheet có dán nhãn. Nếu đổi sang một file PDF khác, bảng này phải được
    lập và kiểm tra lại.
"""

import os
import sys

try:
    import pymupdf
except ImportError:  # pragma: no cover
    sys.exit("Thiếu pymupdf. Chạy: pip install pymupdf pillow")

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Thiếu Pillow. Chạy: pip install pymupdf pillow")


# (trang, hàng, cột) -> slug của lá bài. Trang, hàng và cột đếm từ 1.
GRID = {
    "p01_r1c1": "the-lovers",          "p01_r1c2": "five-of-pentacles",   "p01_r1c3": "temperance",
    "p01_r2c1": "the-emperor",         "p01_r2c2": "the-empress",         "p01_r2c3": "ten-of-pentacles",
    "p02_r1c1": "the-sun",             "p02_r1c2": "queen-of-pentacles",  "p02_r1c3": "three-of-swords",
    "p02_r2c1": "ace-of-swords",       "p02_r2c2": "four-of-pentacles",   "p02_r2c3": "page-of-pentacles",
    "p03_r1c1": "two-of-pentacles",    "p03_r1c2": "seven-of-swords",     "p03_r1c3": "ace-of-wands",
    "p03_r2c1": "ace-of-pentacles",    "p03_r2c2": "the-hanged-man",      "p03_r2c3": "the-hermit",
    "p04_r1c1": "five-of-cups",        "p04_r1c2": "eight-of-pentacles",  "p04_r1c3": "knight-of-pentacles",
    "p04_r2c1": "two-of-wands",        "p04_r2c2": "strength",            "p04_r2c3": "four-of-swords",
    "p05_r1c1": "page-of-cups",        "p05_r1c2": "knight-of-cups",      "p05_r1c3": "two-of-swords",
    "p05_r2c1": "ten-of-swords",       "p05_r2c2": "ace-of-cups",         "p05_r2c3": "queen-of-swords",
    "p06_r1c1": "page-of-wands",       "p06_r1c2": "six-of-swords",       "p06_r1c3": "four-of-wands",
    "p06_r2c1": "six-of-pentacles",    "p06_r2c2": "three-of-wands",      "p06_r2c3": "eight-of-wands",
    "p07_r1c1": "nine-of-swords",      "p07_r1c2": "eight-of-cups",       "p07_r1c3": "nine-of-cups",
    "p07_r2c1": "the-fool",            "p07_r2c2": "the-devil",           "p07_r2c3": "the-tower",
    "p08_r1c1": "page-of-swords",      "p08_r1c2": "the-magician",        "p08_r1c3": "seven-of-pentacles",
    "p08_r2c1": "ten-of-cups",         "p08_r2c2": "eight-of-swords",     "p08_r2c3": "two-of-cups",
    "p09_r1c1": "knight-of-swords",    "p09_r1c2": "king-of-swords",      "p09_r1c3": "five-of-swords",
    "p09_r2c1": "king-of-cups",        "p09_r2c2": "five-of-wands",       "p09_r2c3": "seven-of-wands",
    "p10_r1c1": "nine-of-pentacles",   "p10_r1c2": "the-moon",            "p10_r1c3": "knight-of-wands",
    "p10_r2c1": "six-of-wands",        "p10_r2c2": "seven-of-cups",       "p10_r2c3": "the-high-priestess",
    "p11_r1c1": "king-of-pentacles",   "p11_r1c2": "the-chariot",         "p11_r1c3": "the-star",
    "p11_r2c1": "ten-of-wands",        "p11_r2c2": "three-of-pentacles",  "p11_r2c3": "three-of-cups",
    "p12_r1c1": "queen-of-cups",       "p12_r1c2": "wheel-of-fortune",    "p12_r1c3": "death",
    "p12_r2c1": "four-of-cups",        "p12_r2c2": "six-of-cups",         "p12_r2c3": "the-world",
    "p13_r1c1": "king-of-wands",       "p13_r1c2": "the-hierophant",      "p13_r1c3": "queen-of-wands",
    "p13_r2c1": "nine-of-wands",       "p13_r2c2": "justice",             "p13_r2c3": "judgement",
}

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "cards")
THUMB_DIR = os.path.join(OUT_DIR, "thumbs")

FULL_QUALITY = 78
THUMB_SIZE = (140, 240)
THUMB_QUALITY = 76


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Cách dùng: python scripts/extract-images.py <file.pdf>")

    pdf_path = sys.argv[1]
    if not os.path.isfile(pdf_path):
        sys.exit(f"Không tìm thấy file: {pdf_path}")

    if len(GRID) != 78 or len(set(GRID.values())) != 78:
        sys.exit("Bảng GRID phải có đúng 78 ô và 78 slug khác nhau.")

    os.makedirs(THUMB_DIR, exist_ok=True)

    doc = pymupdf.open(pdf_path)
    if len(doc) != 13:
        sys.exit(f"Kỳ vọng PDF có 13 trang, file này có {len(doc)}.")

    written = []
    for page_index, page in enumerate(doc):
        images = page.get_image_info(xrefs=True)
        if len(images) != 6:
            sys.exit(f"Trang {page_index + 1} có {len(images)} ảnh, kỳ vọng 6.")

        # Sắp theo hàng (toạ độ y) rồi theo cột (toạ độ x).
        images.sort(key=lambda box: (round(box["bbox"][1] / 50), box["bbox"][0]))

        for slot, box in enumerate(images):
            key = f"p{page_index + 1:02d}_r{slot // 3 + 1}c{slot % 3 + 1}"
            slug = GRID.get(key)
            if not slug:
                sys.exit(f"Bảng GRID thiếu ô {key}.")

            pixmap = pymupdf.Pixmap(doc, box["xref"])
            if pixmap.n > 3:
                pixmap = pymupdf.Pixmap(pymupdf.csRGB, pixmap)

            tmp_path = os.path.join(OUT_DIR, f"{slug}.tmp.png")
            pixmap.save(tmp_path)

            with Image.open(tmp_path) as image:
                rgb = image.convert("RGB")
                rgb.save(os.path.join(OUT_DIR, f"{slug}.webp"), "WEBP",
                         quality=FULL_QUALITY, method=6)
                rgb.resize(THUMB_SIZE, Image.LANCZOS).save(
                    os.path.join(THUMB_DIR, f"{slug}.webp"), "WEBP",
                    quality=THUMB_QUALITY, method=6)

            os.remove(tmp_path)
            written.append(slug)

    if len(written) != 78:
        sys.exit(f"Chỉ ghi được {len(written)} ảnh, cần 78.")

    print(f"Đã ghi {len(written)} ảnh đầy đủ và {len(written)} thumbnail.")
    print(f"  {os.path.normpath(OUT_DIR)}")
    print(f"  {os.path.normpath(THUMB_DIR)}")


if __name__ == "__main__":
    main()
