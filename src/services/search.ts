import { SUIT_LABELS, cards } from '@/data/cards';
import type { TarotCard } from '@/types';
import { normalize } from '@/utils';

export type SearchField =
  | 'name'
  | 'meaning'
  | 'keyword'
  | 'symbol'
  | 'lesson'
  | 'message'
  | 'arcana'
  | 'suit'
  | 'element'
  | 'planet'
  | 'zodiac';

export const SEARCH_FIELD_LABELS: Record<SearchField, string> = {
  name: 'Tên lá',
  meaning: 'Ý nghĩa',
  keyword: 'Từ khóa',
  symbol: 'Biểu tượng',
  lesson: 'Bài học',
  message: 'Thông điệp',
  arcana: 'Nhóm',
  suit: 'Bộ',
  element: 'Nguyên tố',
  planet: 'Hành tinh',
  zodiac: 'Cung',
};

interface FieldIndex {
  field: SearchField;
  text: string;
  norm: string;
}

interface CardIndex {
  card: TarotCard;
  fields: FieldIndex[];
}

function fieldsFor(card: TarotCard): FieldIndex[] {
  const entries: Array<[SearchField, string]> = [
    ['name', [card.nameEn, card.nameVi, card.rank ?? '', card.romanNumeral ?? ''].join(' ')],
    [
      'meaning',
      [
        card.overview,
        ...card.upright.keyPoints,
        card.upright.love,
        card.upright.careerStudy,
        card.upright.finance,
        card.upright.personalGrowth,
        ...card.reversed.keyPoints,
        card.reversed.coreIssue,
        card.reversed.adjustment ?? '',
      ].join(' '),
    ],
    ['keyword', [...card.keywords, ...card.quickKeywords, ...card.reversedKeywords].join(' ')],
    ['symbol', card.symbols.map((s) => `${s.name} ${s.meaning}`).join(' ')],
    ['lesson', [card.lesson, ...card.reflectionQuestions].join(' ')],
    ['message', card.shortMessage],
    ['arcana', card.arcana === 'major' ? 'major arcana ẩn chính' : 'minor arcana ẩn phụ'],
    ['suit', card.suit ? `${card.suit} ${SUIT_LABELS[card.suit]}` : ''],
    // Ba trường dưới chỉ được đưa vào chỉ mục khi tài liệu nguồn có dữ liệu.
    ['element', card.element ?? ''],
    ['planet', card.planet ?? ''],
    ['zodiac', card.zodiac ?? ''],
  ];

  return entries
    .filter(([, text]) => text.trim().length > 0)
    .map(([field, text]) => ({ field, text, norm: normalize(text) }));
}

const index: CardIndex[] = cards.map((card) => ({ card, fields: fieldsFor(card) }));

export interface SearchHit {
  card: TarotCard;
  score: number;
  matchedFields: SearchField[];
  /** Đoạn văn bản chứa từ khóa, dùng để hiển thị và highlight. */
  snippet: { field: SearchField; text: string } | null;
}

const FIELD_WEIGHT: Record<SearchField, number> = {
  name: 100,
  keyword: 60,
  message: 30,
  symbol: 25,
  meaning: 20,
  lesson: 15,
  arcana: 10,
  suit: 10,
  element: 8,
  planet: 8,
  zodiac: 8,
};

function snippetAround(text: string, norm: string, needle: string): string {
  const at = norm.indexOf(needle);
  if (at === -1) return text.slice(0, 120);
  const start = Math.max(0, at - 48);
  const end = Math.min(text.length, at + needle.length + 72);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}

export function searchCards(
  query: string,
  fields: SearchField[] | null = null,
  limit = 78,
): SearchHit[] {
  const needle = normalize(query);
  if (needle.length < 1) return [];

  const allowed = fields && fields.length ? new Set(fields) : null;
  const hits: SearchHit[] = [];

  for (const entry of index) {
    let score = 0;
    const matchedFields: SearchField[] = [];
    let snippet: SearchHit['snippet'] = null;

    for (const f of entry.fields) {
      if (allowed && !allowed.has(f.field)) continue;
      const at = f.norm.indexOf(needle);
      if (at === -1) continue;

      matchedFields.push(f.field);
      let weight = FIELD_WEIGHT[f.field];
      if (at === 0) weight += 25;
      if (f.norm === needle) weight += 50;
      score += weight;

      if (!snippet && f.field !== 'arcana' && f.field !== 'suit') {
        snippet = { field: f.field, text: snippetAround(f.text, f.norm, needle) };
      }
    }

    if (score > 0) hits.push({ card: entry.card, score, matchedFields, snippet });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.card.number - b.card.number)
    .slice(0, limit);
}

/** Chia văn bản thành các đoạn khớp và không khớp để highlight mà không dùng innerHTML. */
export function highlightParts(text: string, query: string): Array<{ text: string; hit: boolean }> {
  const needle = normalize(query);
  if (!needle) return [{ text, hit: false }];

  const norm = normalize(text);
  // normalize() giữ nguyên số ký tự cho tiếng Việt (chỉ bỏ dấu tổ hợp),
  // nên chỉ dùng lối cắt theo chỉ số khi độ dài trùng khớp.
  if (norm.length !== text.length) return [{ text, hit: false }];

  const parts: Array<{ text: string; hit: boolean }> = [];
  let cursor = 0;
  let at = norm.indexOf(needle);
  while (at !== -1) {
    if (at > cursor) parts.push({ text: text.slice(cursor, at), hit: false });
    parts.push({ text: text.slice(at, at + needle.length), hit: true });
    cursor = at + needle.length;
    at = norm.indexOf(needle, cursor);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false });
  return parts;
}
