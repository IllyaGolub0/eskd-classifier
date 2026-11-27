import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { GlossaryItem } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';
import { localizeEskdText } from '../utils/ukrainizer';
import { normalizeText } from '../utils/synonyms';

interface GlossaryViewProps {
  lang: Lang;
  items: GlossaryItem[] | null;
  loading: boolean;
  onOpenLightbox: (src: string, caption: string) => void;
}

export const GlossaryView: React.FC<GlossaryViewProps> = ({
  lang,
  items,
  loading,
  onOpenLightbox,
}) => {
  const [query, setQuery] = useState('');
  const t = UI_STRINGS[lang];

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = normalizeText(query);
    if (!q) return items;
    return items.filter((it) => {
      const ukTerm = localizeEskdText(it.term, 'uk');
      const ukDef = localizeEskdText(it.definition, 'uk');
      return (
        normalizeText(it.term + ' ' + ukTerm).includes(q) ||
        normalizeText(it.definition + ' ' + ukDef).includes(q) ||
        String(it.num) === q
      );
    });
  }, [items, query]);

  if (loading || !items) {
    return <div className="card card-pad">{t.glossaryLoading}</div>;
  }

  return (
    <div className="main-pane">
      <div className="search-box-card">
        <div>
          <strong style={{ fontSize: 16 }}>{t.glossaryTitle}</strong>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {t.glossarySubtitle(items.length)}
          </div>
        </div>
        <div className="search-input-row">
          <Search size={18} color="var(--accent)" />
          <input
            type="text"
            className="search-input"
            style={{ fontSize: 15 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.glossarySearchPlaceholder}
          />
          {query && (
            <button type="button" className="clear-btn" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="glossary-grid">
        {filtered.map((g) => {
          const termDisp = localizeEskdText(g.term, lang);
          const defDisp = localizeEskdText(g.definition, lang);
          return (
            <article key={g.num} className="glossary-card">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="code-badge" style={{ fontSize: 12, padding: '2px 7px' }}>
                  #{g.num}
                </span>
                <strong style={{ fontSize: 14 }}>{termDisp}</strong>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {defDisp}
              </p>
              {g.image && (
                <div
                  className="glossary-img-wrap"
                  onClick={() => onOpenLightbox(g.image!, `${g.num}. ${termDisp}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      onOpenLightbox(g.image!, `${g.num}. ${termDisp}`);
                    }
                  }}
                >
                  <img src={g.image} alt={termDisp} loading="lazy" />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
