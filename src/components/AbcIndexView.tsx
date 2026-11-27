import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AbcEntry, MetaData } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';
import { buildQueryTokens, collapseDoubleLetters, normalizeText } from '../utils/synonyms';
import { localizeEskdText } from '../utils/ukrainizer';
import { getShortClassLabel } from '../utils/classLabels';
import { HighlightText } from '../utils/highlight';

interface AbcIndexViewProps {
  meta: MetaData | null;
  lang: Lang;
  abcEntries: AbcEntry[] | null;
  loading: boolean;
  onSelectCode: (code: string) => void;
  getShortDesc: (code: string) => string;
}

export const AbcIndexView: React.FC<AbcIndexViewProps> = ({
  meta,
  lang,
  abcEntries,
  loading,
  onSelectCode,
  getShortDesc,
}) => {
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [limit, setLimit] = useState(100);
  const t = UI_STRINGS[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'uk-UA';

  useEffect(() => {
    setLimit(100);
  }, [query, letter, classFilter, lang]);

  const letters = useMemo(() => {
    if (!abcEntries) return [];
    const s = new Set<string>();
    abcEntries.forEach((e) => {
      const disp = localizeEskdText(e.term, lang);
      if (disp) s.add(disp[0].toUpperCase());
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b, locale));
  }, [abcEntries, lang, locale]);

  const { filtered, highlightTerms } = useMemo(() => {
    if (!abcEntries) return { filtered: [] as AbcEntry[], highlightTerms: [] as string[] };
    const trimmed = query.trim();
    const { tokens } = buildQueryTokens(trimmed, true);
    const hl: string[] = trimmed ? trimmed.split(/\s+/).filter((w) => w.length >= 2) : [];
    tokens.forEach((tk) => {
      hl.push(...tk.primaryVariants);
      tk.synonymClauses.forEach((c) => hl.push(...c));
    });

    const out = abcEntries.filter((e) => {
      const disp = localizeEskdText(e.term, lang);
      if (letter !== 'ALL' && disp[0]?.toUpperCase() !== letter) return false;
      if (classFilter !== 'all' && !e.classes.includes(classFilter)) return false;
      if (tokens.length === 0) return true;
      const hay = collapseDoubleLetters(normalizeText(e.term + ' ' + disp));
      return tokens.every((tk) => {
        if (tk.primaryVariants.some((v) => hay.includes(collapseDoubleLetters(v)))) return true;
        return tk.synonymClauses.some((clause) =>
          clause.every((part) => hay.includes(collapseDoubleLetters(part))),
        );
      });
    });

    return { filtered: out, highlightTerms: hl };
  }, [abcEntries, query, letter, classFilter, lang]);

  if (loading || !abcEntries) {
    return <div className="card card-pad">{t.abcLoading}</div>;
  }

  return (
    <div className="main-pane">
      <div className="search-box-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong style={{ fontSize: 16 }}>{t.abcTitle}</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {t.abcSubtitle(abcEntries.length.toLocaleString(locale))}
            </div>
          </div>
          <select
            className="filter-select"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="all">{t.abcAllClasses}</option>
            {meta?.classes
              .filter((c) => c.hasAbc)
              .map((c) => (
                <option key={c.code} value={c.code}>
                  {t.classLabel(c.code)} — {getShortClassLabel(c.code, lang)}
                </option>
              ))}
          </select>
        </div>

        <div className="search-input-row">
          <Search size={18} color="var(--accent)" />
          <input
            type="text"
            className="search-input"
            style={{ fontSize: 15 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.abcSearchPlaceholder}
          />
          {query && (
            <button type="button" className="clear-btn" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>

        <div className="letter-bar">
          <button
            type="button"
            className={`letter-btn ${letter === 'ALL' ? 'active' : ''}`}
            onClick={() => setLetter('ALL')}
          >
            {t.abcAllLetters}
          </button>
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              className={`letter-btn ${letter === l ? 'active' : ''}`}
              onClick={() => setLetter(letter === l ? 'ALL' : l)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        {t.abcShowing(
          Math.min(limit, filtered.length).toLocaleString(locale),
          filtered.length.toLocaleString(locale),
        )}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table className="abc-table">
          <tbody>
            {filtered.slice(0, limit).map((entry, idx) => (
              <tr key={`${entry.sourceClass}-${idx}`}>
                <td className="abc-term-cell">
                  <HighlightText text={localizeEskdText(entry.term, lang)} terms={highlightTerms} />
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {t.abcIndexOfClass(entry.sourceClass)}
                  </div>
                </td>
                <td>
                  <div className="abc-codes-cell">
                    {entry.refs.map((ref, ridx) => {
                      if (!ref.target) {
                        return (
                          <span key={ridx} className="abc-code-disabled">
                            {ref.raw} ({t.abcNotInChm})
                          </span>
                        );
                      }
                      const desc = getShortDesc(ref.target);
                      const isFallback = ref.match === 'ancestor_fallback';
                      return (
                        <button
                          key={ridx}
                          type="button"
                          className={`abc-code-btn ${isFallback ? 'fallback' : ''}`}
                          onClick={() => onSelectCode(ref.target!)}
                          title={`${ref.target}: ${desc}`}
                        >
                          {ref.raw}
                          {ref.match === 'group_wildcard' && ref.target !== ref.raw ? ` → ${ref.target}` : ''}
                          {isFallback ? ` → ${ref.target}*` : ''}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length > limit && (
        <div style={{ textAlign: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setLimit((v) => v + 100)}
          >
            {t.abcShowMore100}
          </button>
        </div>
      )}
    </div>
  );
};
