/**
 * Trích xuất toàn bộ 78 lá bài từ tài liệu nguồn (scripts/source.md)
 * thành src/data/cards.json.
 *
 * Chạy: npm run extract
 *
 * Script không tự sinh nội dung. Mọi trường đều được lấy nguyên văn từ
 * tài liệu nguồn; trường nào tài liệu không có thì để null / [] / "".
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, 'source.md');
const OUT = join(here, '..', 'src', 'data', 'cards.json');

const ROMAN = {
  '0': 0, I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9,
  X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17,
  XVIII: 18, XIX: 19, XX: 20, XXI: 21,
};

const RANKS = {
  Ace: 1, Two: 2, Three: 3, Four: 4, Five: 5, Six: 6, Seven: 7, Eight: 8,
  Nine: 9, Ten: 10, Page: 11, Knight: 12, Queen: 13, King: 14,
};

const SUITS = { Wands: 'wands', Cups: 'cups', Swords: 'swords', Pentacles: 'pentacles' };

/** Bỏ ký tự escape và emphasis của Markdown, giữ nguyên nội dung chữ. */
function clean(s) {
  return s
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[\s(“"'])\*(?!\s)([^*]+?)\*(?=$|[\s).,;:”"'])/g, '$1$2')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Cắt một section theo tiêu đề h3 trong khối của lá bài. */
function section(block, title) {
  const marker = `### **${title}**`;
  const start = block.indexOf(marker);
  if (start === -1) throw new Error(`Thiếu section "${title}"`);
  const after = block.slice(start + marker.length);
  const next = after.indexOf('\n### **');
  return (next === -1 ? after : after.slice(0, next)).trim();
}

const bullets = (sec) =>
  sec
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('* '))
    .map((l) => clean(l.slice(2)))
    .filter(Boolean);

const paragraphs = (sec) =>
  sec
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('* '))
    .map(clean)
    .filter(Boolean);

/** Bảng tra cứu nhanh ở cuối tài liệu: từ khóa cô đọng cho lá xuôi và lá đảo. */
function parseQuickTable(raw) {
  const start = raw.indexOf('# **Bảng tra cứu nhanh');
  const table = raw.slice(start);
  const map = new Map();
  for (const line of table.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => clean(c));
    if (cells.length < 6) continue;
    if (!/^\d+$/.test(cells[0])) continue;
    map.set(cells[1], {
      quickUpright: cells[4].split(',').map((s) => s.trim()).filter(Boolean),
      quickReversed: cells[5].split(',').map((s) => s.trim()).filter(Boolean),
    });
  }
  return map;
}

function parseHeading(heading) {
  const [left, nameVi] = heading.split(' – ').map((s) => clean(s));
  if (!nameVi) throw new Error(`Không tách được tên: ${heading}`);

  const majorMatch = left.match(/^([0IVXL]+)\.\s*(.+)$/);
  if (majorMatch && ROMAN[majorMatch[1]] !== undefined) {
    const romanNumeral = majorMatch[1];
    return {
      nameEn: majorMatch[2].trim(),
      nameVi,
      number: ROMAN[romanNumeral],
      romanNumeral,
      rank: null,
      arcana: 'major',
      suit: null,
    };
  }

  const minorMatch = left.match(/^(\w+) of (\w+)$/);
  if (!minorMatch) throw new Error(`Không nhận dạng được tiêu đề: ${heading}`);
  const [, rank, suitEn] = minorMatch;
  if (!RANKS[rank] || !SUITS[suitEn]) throw new Error(`Rank/suit lạ: ${left}`);
  return {
    nameEn: left,
    nameVi,
    number: RANKS[rank],
    romanNumeral: null,
    rank,
    arcana: 'minor',
    suit: SUITS[suitEn],
  };
}

function main() {
  const raw = readFileSync(SRC, 'utf8');
  const quick = parseQuickTable(raw);

  const blocks = raw.split('\n## **').slice(1);
  const cards = [];

  for (const block of blocks) {
    if (!block.includes('### **Các biểu tượng chính**')) continue;
    const heading = block.slice(0, block.indexOf('**'));
    const base = parseHeading(heading);
    const slug = slugify(base.nameEn);

    // Đoạn tổng quan: nằm giữa tiêu đề lá và section biểu tượng đầu tiên.
    const overview = paragraphs(
      block.slice(heading.length + 2, block.indexOf('### **Các biểu tượng chính**')),
    ).join('\n\n');

    const symbols = bullets(section(block, 'Các biểu tượng chính')).map((line) => {
      const idx = line.indexOf(': ');
      return idx === -1
        ? { name: line, meaning: '' }
        : { name: line.slice(0, idx).trim(), meaning: line.slice(idx + 2).trim() };
    });

    const upSec = section(block, 'Khi lá bài xuôi');
    const upParas = paragraphs(upSec);
    if (upParas.length !== 5) {
      throw new Error(`${base.nameEn}: kỳ vọng 5 đoạn ở phần xuôi, có ${upParas.length}`);
    }

    const revSec = section(block, 'Khi lá bài đảo ngược');
    const revParas = paragraphs(revSec);
    if (revParas.length !== 2) {
      throw new Error(`${base.nameEn}: kỳ vọng 2 đoạn ở phần đảo, có ${revParas.length}`);
    }
    let coreIssue = revParas[1];
    let adjustment = null;
    const adjIdx = coreIssue.indexOf('Hướng điều chỉnh');
    if (adjIdx > 0) {
      adjustment = coreIssue.slice(adjIdx).trim();
      coreIssue = coreIssue.slice(0, adjIdx).trim();
    }

    const kwSec = section(block, 'Từ khóa');
    const kwLines = kwSec.split(/\n\s*\n/).map((l) => l.trim()).filter(Boolean);
    const keywords = clean(kwLines[0])
      .split(/\s*[–-]\s*/)
      .map((k) => k.trim())
      .filter(Boolean);

    const sourceLine = kwLines.find((l) => l.includes('Nguồn tham khảo')) ?? '';
    const sourceReferences = clean(sourceLine)
      .replace(/^Nguồn tham khảo trong sách:\s*/, '')
      .split(/,\s*(?=tr\.)/)
      .map((s) => s.trim())
      .filter(Boolean);

    const q = quick.get(base.nameEn) ?? { quickUpright: [], quickReversed: [] };

    cards.push({
      id: slug,
      slug,
      nameEn: base.nameEn,
      nameVi: base.nameVi,
      displayName: `${base.nameEn} – ${base.nameVi}`,
      number: base.number,
      romanNumeral: base.romanNumeral,
      rank: base.rank,
      arcana: base.arcana,
      suit: base.suit,
      image: `${slug}.webp`,
      imageAlt: `Lá ${base.nameEn} (${base.nameVi}) trong bộ Tarot Rider–Waite–Smith`,
      imageCredit: 'Pamela Colman Smith, bộ Rider–Waite–Smith (1909)',
      imageLicense: 'Public domain (Hoa Kỳ) – bản in 1909, hết hạn bản quyền',
      overview,
      symbols,
      upright: {
        keyPoints: bullets(upSec),
        love: upParas[1],
        careerStudy: upParas[2],
        finance: upParas[3],
        personalGrowth: upParas[4],
        additionalMeaning: null,
      },
      reversed: {
        keyPoints: bullets(revSec),
        coreIssue,
        adjustment,
        additionalMeaning: null,
      },
      lesson: paragraphs(section(block, 'Bài học của lá bài')).join('\n\n'),
      reflectionQuestions: bullets(section(block, 'Câu hỏi tự suy ngẫm')),
      shortMessage: clean(section(block, 'Thông điệp ngắn gọn')).replace(/^[“"]|[”"]$/g, ''),
      keywords,
      quickKeywords: q.quickUpright,
      reversedKeywords: q.quickReversed,
      // Tài liệu nguồn không cung cấp dữ liệu chiêm tinh, không tự thêm.
      element: null,
      planet: null,
      zodiac: null,
      sourceReferences,
    });
  }

  // Kiểm tra tính toàn vẹn trước khi ghi ra file.
  const errors = [];
  if (cards.length !== 78) errors.push(`Số lá = ${cards.length}, cần 78`);
  const majors = cards.filter((c) => c.arcana === 'major');
  if (majors.length !== 22) errors.push(`Major Arcana = ${majors.length}, cần 22`);
  for (const suit of Object.values(SUITS)) {
    const n = cards.filter((c) => c.suit === suit).length;
    if (n !== 14) errors.push(`Bộ ${suit} = ${n}, cần 14`);
  }
  const ids = new Set();
  for (const c of cards) {
    if (ids.has(c.id)) errors.push(`ID trùng: ${c.id}`);
    ids.add(c.id);
    if (!c.nameEn || !c.nameVi || !c.overview || !c.keywords.length) {
      errors.push(`Thiếu dữ liệu bắt buộc: ${c.id}`);
    }
    if (!c.symbols.length) errors.push(`Không có biểu tượng: ${c.id}`);
    if (!c.reflectionQuestions.length) errors.push(`Không có câu hỏi: ${c.id}`);
  }
  const majorNumbers = majors.map((c) => c.number).sort((a, b) => a - b);
  if (majorNumbers.join(',') !== [...Array(22).keys()].join(',')) {
    errors.push('Major Arcana không đủ số 0–21');
  }
  if (errors.length) {
    console.error('Trích xuất thất bại:\n' + errors.map((e) => ` - ${e}`).join('\n'));
    process.exit(1);
  }

  const order = { major: 0, wands: 1, cups: 2, swords: 3, pentacles: 4 };
  cards.sort(
    (a, b) => order[a.suit ?? 'major'] - order[b.suit ?? 'major'] || a.number - b.number,
  );

  writeFileSync(OUT, JSON.stringify(cards, null, 2) + '\n', 'utf8');
  const chars = cards.reduce((n, c) => n + JSON.stringify(c).length, 0);
  console.log(`Đã ghi ${cards.length} lá vào src/data/cards.json (${(chars / 1024).toFixed(0)} KB nội dung)`);
}

main();
