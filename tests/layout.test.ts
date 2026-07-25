import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/index.css', 'utf8');
const layout = readFileSync('src/components/layout/index.tsx', 'utf8');
const html = readFileSync('index.html', 'utf8');

/** Lấy phần thân của một rule theo selector, để kiểm tra từng khai báo. */
function ruleBody(source: string, selector: string): string {
  const at = source.indexOf(selector);
  expect(at, `không tìm thấy selector ${selector}`).toBeGreaterThan(-1);
  const open = source.indexOf('{', at);
  const close = source.indexOf('}', open);
  return source.slice(open + 1, close);
}

describe('viewport meta', () => {
  it('có viewport-fit=cover để dùng hết màn hình iPhone', () => {
    expect(html).toMatch(/name="viewport"[\s\S]*?viewport-fit=cover/);
    expect(html).toContain('width=device-width');
  });

  it('có meta cho PWA trên iOS', () => {
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('content="black-translucent"');
  });
});

describe('chiều cao gốc', () => {
  it('html, body và #root dùng min-height, không dùng height cố định', () => {
    const body = ruleBody(css, 'html,\n  body,\n  #root');
    expect(body).toContain('min-height: 100%');
    expect(body).not.toMatch(/(^|[^-])height: 100%/);
  });

  it('có 100dvh kèm 100vh làm fallback', () => {
    expect(css).toContain('min-height: 100vh');
    expect(css).toContain('min-height: 100dvh');
    // 100vh phải đứng trước 100dvh để trình duyệt cũ lấy fallback.
    expect(css.indexOf('min-height: 100vh')).toBeLessThan(css.indexOf('min-height: 100dvh'));
  });

  it('không dùng h-screen hay height cố định theo pixel cho app shell', () => {
    expect(css).not.toContain('h-screen');
    expect(layout).not.toContain('h-screen');
    const shell = ruleBody(css, '.phone-shell');
    expect(shell).not.toContain('max-height');
    expect(shell).not.toContain('overflow');
  });

  it('không đặt overflow-x ở html hay body vì sẽ phá position: fixed trên iOS', () => {
    const base = css.slice(0, css.indexOf('@layer components'));
    expect(base).not.toMatch(/overflow-x:\s*hidden/);
  });

  it('html, body, #root và app shell dùng cùng một biến nền', () => {
    expect(ruleBody(css, 'html,\n  body,\n  #root')).toContain('var(--app-background)');
    expect(ruleBody(css, '.phone-shell')).toContain('var(--app-background)');
  });
});

describe('bottom navigation và safe area', () => {
  const nav = ruleBody(css, '.app-nav-bar {');

  it('bám cạnh dưới bằng bottom: 0', () => {
    expect(nav).toMatch(/bottom:\s*0/);
  });

  it('safe area nằm trong padding-bottom, không phải bottom hay margin-bottom', () => {
    expect(nav).toContain('padding-bottom: var(--nav-safe-bottom)');
    expect(nav).not.toMatch(/bottom:\s*env\(/);
    expect(nav).not.toMatch(/margin-bottom/);
  });

  it('safe area có sàn tối thiểu để label không sát cạnh máy không có inset', () => {
    expect(css).toContain('--nav-safe-bottom: max(env(safe-area-inset-bottom), 0.5rem)');
  });

  it('không nơi nào neo phần tử bằng bottom: env(safe-area-inset-bottom)', () => {
    expect(css).not.toMatch(/bottom:\s*calc\(env\(safe-area-inset-bottom\)/);
    expect(layout).not.toMatch(/bottom-\[env\(/);
  });

  it('chiều cao chỗ chừa cho nội dung suy ra từ chiều cao nav, không phải số pixel cố định', () => {
    const pbNav = ruleBody(css, '.pad-for-nav');
    expect(pbNav).toContain('var(--nav-total-height)');
    expect(pbNav).not.toMatch(/\d+px/);
  });

  it('tổng chiều cao nav gồm phần nội dung cộng safe area', () => {
    expect(css).toContain(
      '--nav-total-height: calc(var(--nav-content-height) + var(--nav-safe-bottom))',
    );
  });

  it('mỗi tab dùng đúng biến chiều cao nội dung nav', () => {
    expect(ruleBody(css, '.app-nav-bar__item')).toContain('var(--nav-content-height)');
    expect(layout).toContain('app-nav-bar__item');
  });
});

describe('CSS đã build (production)', () => {
  const dist = existsSync('dist/assets')
    ? readdirSync('dist/assets').find((f) => f.startsWith('index-') && f.endsWith('.css'))
    : undefined;
  const built = dist ? readFileSync(`dist/assets/${dist}`, 'utf8') : '';

  /**
   * Tailwind sinh utility từ mọi key trong theme.spacing. Một key tên `nav` sẽ
   * tạo ra `.bottom-nav{bottom:...}` và `.pb-nav{padding-bottom:...}` nằm ở
   * utilities layer, đè lên component class cùng tên. Đây từng là nguyên nhân
   * đẩy bottom navigation lên khỏi cạnh dưới, nên phải khoá lại.
   */
  it('theme.spacing không có key nào trùng tên với class layout', () => {
    const config = readFileSync('tailwind.config.js', 'utf8');
    expect(config).not.toMatch(/\bspacing:\s*\{/);
  });

  it.skipIf(!dist)('bottom của thanh nav trong bundle là 0, không bị utility ghi đè', () => {
    const declarations = [...built.matchAll(/\.app-nav-bar\{([^}]*)\}/g)].map((m) => m[1]);
    expect(declarations.length).toBeGreaterThan(0);
    // Khai báo bottom cuối cùng mới là khai báo có hiệu lực.
    const bottoms = declarations
      .flatMap((d) => [...d.matchAll(/(?:^|;)bottom:([^;]*)/g)])
      .map((m) => m[1].trim());
    expect(bottoms.at(-1)).toBe('0');
  });

  it.skipIf(!dist)('không có class layout nào bị khai báo trùng trong bundle', () => {
    for (const cls of ['app-nav-bar', 'pad-for-nav', 'above-app-nav']) {
      const count = [...built.matchAll(new RegExp(`\\.${cls}\\{`, 'g'))].length;
      expect(count, cls).toBe(1);
    }
  });
});
