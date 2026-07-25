/**
 * Image manifest: ánh xạ slug của lá bài sang ảnh WebP đã đóng gói trong bundle.
 *
 * Ảnh được lấy từ bộ in Rider–Waite–Smith công cộng (Pamela Colman Smith, 1909)
 * kèm theo tài liệu nguồn, cắt ra và chuyển sang WebP bằng scripts/build-images.
 * Không hotlink ảnh từ bên ngoài.
 */

const fullModules = import.meta.glob('../assets/cards/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const thumbModules = import.meta.glob('../assets/cards/thumbs/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

function bySlug(modules: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(modules)) {
    const slug = path.slice(path.lastIndexOf('/') + 1).replace(/\.webp$/, '');
    out[slug] = url;
  }
  return out;
}

export const cardImages = bySlug(fullModules);
export const cardThumbs = bySlug(thumbModules);

export const IMAGE_CREDIT = 'Pamela Colman Smith · bộ Rider–Waite–Smith, bản in 1909';
export const IMAGE_LICENSE = 'Public domain tại Hoa Kỳ (bản in 1909 đã hết hạn bản quyền)';

export function getCardImage(slug: string): string | null {
  return cardImages[slug] ?? null;
}

export function getCardThumb(slug: string): string | null {
  return cardThumbs[slug] ?? cardImages[slug] ?? null;
}
