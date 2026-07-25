import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { Header, Screen } from '@/components/layout';
import { Chip, EmptyState } from '@/components/ui';
import {
  SEARCH_FIELD_LABELS,
  highlightParts,
  searchCards,
  type SearchField,
} from '@/services/search';
import { cards, groupLabel } from '@/data/cards';

const FIELD_ORDER: SearchField[] = [
  'name',
  'keyword',
  'meaning',
  'symbol',
  'lesson',
  'message',
  'arcana',
  'suit',
];

/** Trường chiêm tinh chỉ hiện khi trong dữ liệu thật sự có giá trị. */
const ASTRO_FIELDS: SearchField[] = (['element', 'planet', 'zodiac'] as SearchField[]).filter(
  (field) => cards.some((card) => card[field as 'element' | 'planet' | 'zodiac']),
);

function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((part, i) =>
        part.hit ? (
          <mark key={i} className="rounded bg-gold/25 px-0.5 text-gold-soft">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [fields, setFields] = useState<SearchField[]>([]);

  const available = [...FIELD_ORDER, ...ASTRO_FIELDS];
  const hits = useMemo(() => searchCards(query, fields.length ? fields : null), [query, fields]);

  function toggleField(field: SearchField) {
    setFields((list) =>
      list.includes(field) ? list.filter((f) => f !== field) : [...list, field],
    );
  }

  return (
    <>
      <Header title="Tìm kiếm" subtitle="Không phân biệt dấu và chữ hoa" back />

      <Screen className="flex flex-col gap-3">
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: nu tu te, khoi dau, thanh cong"
            aria-label="Từ khóa tìm kiếm"
            className="w-full rounded-xl border border-line/70 bg-surface/70 py-3 pl-9 pr-3 text-ivory placeholder:text-faint"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {available.map((field) => (
            <Chip key={field} active={fields.includes(field)} onClick={() => toggleField(field)}>
              {SEARCH_FIELD_LABELS[field]}
            </Chip>
          ))}
        </div>
        <p className="text-2xs text-faint">
          {fields.length
            ? `Đang tìm trong: ${fields.map((f) => SEARCH_FIELD_LABELS[f]).join(', ')}.`
            : 'Chưa chọn trường nào, đang tìm trong tất cả trường có dữ liệu.'}
        </p>

        {query.trim().length === 0 ? (
          <EmptyState
            title="Nhập từ khóa để tìm"
            description="Bạn có thể gõ không dấu. Tìm được theo tên, ý nghĩa, biểu tượng, bài học và thông điệp."
          />
        ) : hits.length === 0 ? (
          <EmptyState
            title="Không tìm thấy lá nào"
            description="Thử từ ngắn hơn, hoặc bỏ bớt các trường đang lọc."
          />
        ) : (
          <>
            <p className="text-2xs text-muted">{hits.length} lá khớp</p>
            <ul className="flex flex-col gap-2">
              {hits.map(({ card, snippet, matchedFields }) => (
                <li key={card.id}>
                  <Link
                    to={`/card/${card.slug}`}
                    className="panel flex items-stretch gap-3 p-2.5 active:bg-raised/60"
                  >
                    <div className="card-frame w-[54px] shrink-0">
                      <CardImage card={card} thumb className="aspect-[250/429] w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[1.0625rem] text-ivory">
                        <Highlighted text={card.nameEn} query={query} />
                      </p>
                      <p className="truncate text-[0.8125rem] text-muted">
                        <Highlighted text={card.nameVi} query={query} />
                      </p>
                      <p className="mt-0.5 text-2xs text-faint">{groupLabel(card)}</p>
                      {snippet ? (
                        <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-ivory/75">
                          <span className="text-gold/70">
                            {SEARCH_FIELD_LABELS[snippet.field]}:{' '}
                          </span>
                          <Highlighted text={snippet.text} query={query} />
                        </p>
                      ) : null}
                      {matchedFields.length > 1 ? (
                        <p className="mt-1 text-[0.625rem] text-faint">
                          Khớp ở: {matchedFields.map((f) => SEARCH_FIELD_LABELS[f]).join(', ')}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Screen>
    </>
  );
}
