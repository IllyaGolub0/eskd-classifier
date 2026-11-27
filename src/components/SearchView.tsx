import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Box,
  Check,
  Cog,
  Copy,
  Factory,
  FolderTree,
  Image as ImageIcon,
  Info,
  Search,
  Sparkles,
  Truck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { MetaData, SearchResponse, SearchResultItem } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';
import { formatPaddedCode, getDetailImagePath, getLevelLabel } from '../utils/codeFormat';
import { getShortClassLabel } from '../utils/classLabels';
import { localizeEskdText } from '../utils/ukrainizer';
import { HighlightText } from '../utils/highlight';

interface SearchViewProps {
  meta: MetaData | null;
  lang: Lang;
  indexReady: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  classFilter: string;
  onClassFilterChange: (c: string) => void;
  levelFilter: 'all' | 'leaves' | 'groups';
  onLevelFilterChange: (v: 'all' | 'leaves' | 'groups') => void;
  hasImageOnly: boolean;
  onHasImageOnlyChange: (v: boolean) => void;
  useSynonyms: boolean;
  onUseSynonymsChange: (v: boolean) => void;
  exactPhrase: boolean;
  onExactPhraseChange: (v: boolean) => void;
  response: SearchResponse;
  selectedCode: string | null;
  onSelectCode: (code: string) => void;
  onOpenInBrowser: (code: string) => void;
  onSelectClassBrowse: (cls: string) => void;
  onCopy: (text: string, label: string) => void;
  onOpenLightbox: (src: string, caption: string) => void;
  bookmarks: string[];
  recentCodes: string[];
  getShortDesc: (code: string) => string;
}

const DOMAIN_ICONS: Record<string, React.ReactNode> = {
  instruments: <Activity size={18} />,
  details: <Cog size={18} />,
  electrical: <Zap size={18} />,
  mechanical: <Wrench size={18} />,
  transport: <Truck size={18} />,
  industrial: <Factory size={18} />,
  general: <Box size={18} />,
};

export const SearchView: React.FC<SearchViewProps> = ({
  meta,
  lang,
  indexReady,
  query,
  onQueryChange,
  classFilter,
  onClassFilterChange,
  levelFilter,
  onLevelFilterChange,
  hasImageOnly,
  onHasImageOnlyChange,
  useSynonyms,
  onUseSynonymsChange,
  exactPhrase,
  onExactPhraseChange,
  response,
  selectedCode,
  onSelectCode,
  onOpenInBrowser,
  onSelectClassBrowse,
  onCopy,
  onOpenLightbox,
  bookmarks,
  recentCodes,
  getShortDesc,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const t = UI_STRINGS[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'uk-UA';

  const isHomeHero = query.trim() === '' && !selectedCode;

  useEffect(() => {
    setVisibleLimit(40);
  }, [query, classFilter, levelFilter, hasImageOnly, useSynonyms, exactPhrase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        return;
      }
      if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        query.trim() !== '' &&
        response.results.length > 0 &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        const list = response.results.slice(0, visibleLimit);
        const curIdx = list.findIndex((r) => r.node.code === selectedCode);
        const nextIdx =
          e.key === 'ArrowDown'
            ? curIdx < list.length - 1
              ? curIdx + 1
              : 0
            : curIdx > 0
              ? curIdx - 1
              : list.length - 1;
        e.preventDefault();
        onSelectCode(list[nextIdx].node.code);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [query, response.results, visibleLimit, selectedCode, onSelectCode]);

  const sortedFacets = React.useMemo(() => {
    return Object.entries(response.classCounts).sort((a, b) => b[1] - a[1]);
  }, [response.classCounts]);

  const totalFacetAll = React.useMemo(() => {
    return Object.values(response.classCounts).reduce((s, v) => s + v, 0);
  }, [response.classCounts]);

  const userQueryTerms = React.useMemo(() => {
    return query
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
  }, [query]);

  const handleCopy = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    onCopy(code, `${t.codeLabelPrefix} ${code}`);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1300);
  };

  const renderResultCard = (item: SearchResultItem) => {
    const { node, ancestors, matchKind, matchedTerms, abcList } = item;
    const isSelected = selectedCode === node.code;
    const imgPath = getDetailImagePath(node.code, node.hasImg);
    const hlTerms = response.isCodeQuery ? [] : [...matchedTerms, ...userQueryTerms];

    const displayDesc = localizeEskdText(node.desc, lang, node.code);
    const visibleAncestors = ancestors.length > 2 ? ancestors.slice(1) : ancestors;

    return (
      <div
        key={node.code}
        className={`result-card ${isSelected ? 'selected' : ''}`}
        onClick={() => onSelectCode(node.code)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectCode(node.code);
          }
        }}
      >
        {imgPath && (
          <div
            className="result-thumb"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox(imgPath, `${formatPaddedCode(node.code)} — ${displayDesc}`);
            }}
            title={t.sketchZoomTitle}
          >
            <img src={imgPath} alt={`${node.code}`} loading="lazy" />
          </div>
        )}

        <div className="result-card-body">
          <div className="result-top">
            <div className="result-code-group">
              <span className={`code-badge level-${node.level}`}>
                {formatPaddedCode(node.code)}
              </span>
              <span className="level-pill">{getLevelLabel(node.level, lang)}</span>
              <span className="class-domain-tag">
                {node.cls} · {getShortClassLabel(node.cls, lang)}
              </span>
              {matchKind === 'exact_code' && (
                <span className="match-badge exact_code">{t.exactCodeBadge}</span>
              )}
              {matchKind === 'abc_match' && (
                <span className="match-badge abc_match">{t.apuBadge}</span>
              )}
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="mini-btn"
                onClick={(e) => handleCopy(e, node.code)}
                title={t.copyBtn}
              >
                {copiedCode === node.code ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedCode === node.code ? t.copiedShort : t.copyBtn}</span>
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenInBrowser(node.code);
                }}
                title={t.openTreeTooltip}
              >
                <FolderTree size={13} />
              </button>
            </div>
          </div>

          <div className="result-desc">
            <HighlightText text={displayDesc} terms={hlTerms} />
          </div>

          {visibleAncestors.length > 0 && (
            <div className="result-crumb-inline">
              {visibleAncestors.map((a, idx) => {
                const ancText = localizeEskdText(a.desc, lang, a.code);
                return (
                  <React.Fragment key={a.code}>
                    {idx > 0 && <span className="crumb-sep">›</span>}
                    <span>
                      <strong className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {a.code}
                      </strong>{' '}
                      <HighlightText
                        text={ancText.length > 78 ? `${ancText.slice(0, 78)}…` : ancText}
                        terms={hlTerms}
                      />
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {abcList.length > 0 && (
            <div className="result-abc-tags">
              <span>{t.apuPrefix}</span>
              {abcList.slice(0, 4).map((term, idx) => (
                <span key={idx} className="abc-pill">
                  <HighlightText text={localizeEskdText(term, lang)} terms={hlTerms} />
                </span>
              ))}
              {abcList.length > 4 && <span>+{abcList.length - 4}</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="main-pane">
      {isHomeHero && (
        <div className="hero-header">
          <h1 className="hero-title">{t.heroTitle}</h1>
          <p className="hero-subtitle">{t.heroSubtitle}</p>
        </div>
      )}

      <section className={`search-box-card ${isHomeHero ? 'hero-mode' : ''}`}>
        <div className="search-input-row">
          <Search size={21} color="var(--accent)" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={indexReady ? t.searchPlaceholder : t.searchLoadingPlaceholder}
            autoFocus
            aria-label={t.heroTitle}
          />
          {query ? (
            <button
              type="button"
              className="clear-btn"
              onClick={() => {
                onQueryChange('');
                onClassFilterChange('all');
                inputRef.current?.focus();
              }}
              aria-label="Clear"
            >
              <X size={15} />
            </button>
          ) : (
            <span className="kbd-hint">Ctrl K</span>
          )}
        </div>

        {query.trim() !== '' ? (
          <div className="search-toolbar">
            <div className="pill-group" role="group">
              <button
                type="button"
                className={`seg-pill ${levelFilter === 'all' ? 'active' : ''}`}
                onClick={() => onLevelFilterChange('all')}
              >
                {t.levelAll}
              </button>
              <button
                type="button"
                className={`seg-pill ${levelFilter === 'leaves' ? 'active' : ''}`}
                onClick={() => onLevelFilterChange('leaves')}
              >
                {t.levelLeaves}
              </button>
              <button
                type="button"
                className={`seg-pill ${levelFilter === 'groups' ? 'active' : ''}`}
                onClick={() => onLevelFilterChange('groups')}
              >
                {t.levelGroups}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`toggle-chip ${useSynonyms && !exactPhrase ? 'active' : ''}`}
                disabled={exactPhrase}
                onClick={() => onUseSynonymsChange(!useSynonyms)}
                title={t.synChipTitle}
              >
                <Sparkles size={13} />
                <span>{t.synChip}</span>
              </button>

              <button
                type="button"
                className={`toggle-chip ${exactPhrase ? 'active' : ''}`}
                onClick={() => onExactPhraseChange(!exactPhrase)}
                title={t.exactPhraseTitle}
              >
                <span>{t.exactPhraseChip}</span>
              </button>

              <button
                type="button"
                className={`toggle-chip ${hasImageOnly ? 'active' : ''}`}
                onClick={() => onHasImageOnlyChange(!hasImageOnly)}
                title={t.withSketchTitle}
              >
                <ImageIcon size={13} />
                <span>{t.withSketchChip}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="examples-row">
            <span>{t.tryLabel}</span>
            {t.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                className="example-chip"
                onClick={() => {
                  onClassFilterChange('all');
                  onQueryChange(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        {response.fuzzyCorrectedQuery && (
          <div className="info-strip fuzzy">
            <Info size={15} color="var(--amber)" />
            <span>
              {t.fuzzyPrefix} «<strong>{response.query}</strong>» {t.fuzzyMid}{' '}
              <button
                type="button"
                className="expansion-tag"
                onClick={() => onQueryChange(response.fuzzyCorrectedQuery!)}
              >
                {response.fuzzyCorrectedQuery}
              </button>
            </span>
          </div>
        )}

        {response.expansions.length > 0 && !exactPhrase && query.trim() !== '' && (
          <div className="info-strip synonym">
            <Sparkles size={14} color="var(--accent)" />
            <span>{t.synBannerPrefix}</span>
            {response.expansions.map((exp, idx) => (
              <span key={idx} className="expansion-tag">
                {exp.original} → {exp.mapped.slice(0, 2).join(' / ')}
              </span>
            ))}
            <button
              type="button"
              className="mini-btn"
              style={{ marginLeft: 'auto' }}
              onClick={() => onUseSynonymsChange(false)}
            >
              {t.synDisableBtn}
            </button>
            {response.expansions.some((e) => e.note) && lang === 'uk' && (
              <div className="expansion-note">
                {response.expansions
                  .filter((e) => e.note)
                  .map((e) => e.note)
                  .join(' • ')}
              </div>
            )}
          </div>
        )}
      </section>

      {!indexReady ? (
        <div className="card card-pad" style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
          {t.searchIndexLoading}
        </div>
      ) : query.trim() === '' ? (
        meta && (
          <div className="main-pane">
            {(bookmarks.length > 0 || recentCodes.length > 0) && (
              <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="inspector-section-title" style={{ marginBottom: 0 }}>
                  <Bookmark size={13} /> {t.quickAccess} (
                  {bookmarks.length > 0 ? t.bookmarksLabel : t.recentLabel})
                </div>
                <div className="saved-bar">
                  {(bookmarks.length > 0 ? bookmarks : recentCodes.slice(0, 8)).map((c) => {
                    const sd = getShortDesc(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        className="saved-chip"
                        onClick={() => onSelectCode(c)}
                      >
                        <strong className="mono" style={{ color: 'var(--accent)' }}>
                          {formatPaddedCode(c)}
                        </strong>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {sd.slice(0, 42)}
                          {sd.length > 42 ? '…' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="domains-grid">
              {meta.groups.map((grp) => (
                <section key={grp.id} className="domain-launch-card">
                  <div className="domain-card-head">
                    <span className="domain-icon-wrap">{DOMAIN_ICONS[grp.id] || <Box size={18} />}</span>
                    <span className="domain-card-name">{t.groupTitles[grp.id] || grp.title}</span>
                  </div>
                  <div className="domain-class-pills">
                    {grp.classes.map((cc) => {
                      const cm = meta.classes.find((x) => x.code === cc);
                      if (!cm) return null;
                      return (
                        <button
                          key={cm.code}
                          type="button"
                          className="domain-class-pill"
                          onClick={() => onSelectClassBrowse(cm.code)}
                          title={localizeEskdText(cm.title, lang, cm.code)}
                        >
                          <strong>{cm.code}</strong>
                          <span>{getShortClassLabel(cm.code, lang)}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )
      ) : (
        <>
          <div className="results-header">
            <div>
              {response.isCodeQuery ? (
                <span>
                  {t.codeFoundPrefix} <strong className="mono">{response.extractedCode}</strong> —{' '}
                  {t.foundLabel.toLowerCase()}{' '}
                  <strong>{response.totalMatches.toLocaleString(locale)}</strong>
                </span>
              ) : (
                <span>
                  {t.foundLabel}{' '}
                  <strong>{t.foundCount(response.totalMatches.toLocaleString(locale))}</strong>
                  {classFilter !== 'all' &&
                    t.inClassSuffix(classFilter, getShortClassLabel(classFilter, lang))}
                </span>
              )}{' '}
              <span style={{ color: 'var(--text-muted)' }}>
                · {response.elapsedMs} {t.msLabel} · {t.navArrowsHint}
              </span>
            </div>

            {classFilter !== 'all' && (
              <button type="button" className="mini-btn" onClick={() => onClassFilterChange('all')}>
                {t.showAllClasses(totalFacetAll)}
              </button>
            )}
          </div>

          {sortedFacets.length > 1 && (
            <div className="facet-bar">
              <button
                type="button"
                className={`facet-chip ${classFilter === 'all' ? 'active' : ''}`}
                onClick={() => onClassFilterChange('all')}
              >
                <span>{t.allDomains}</span>
                <span className="facet-count">{totalFacetAll}</span>
              </button>
              {sortedFacets.slice(0, 8).map(([cls, count]) => (
                <button
                  key={cls}
                  type="button"
                  className={`facet-chip ${classFilter === cls ? 'active' : ''}`}
                  onClick={() => onClassFilterChange(classFilter === cls ? 'all' : cls)}
                  title={`${t.classLabel(cls)}: ${localizeEskdText(meta?.classes.find((c) => c.code === cls)?.title || '', lang, cls)}`}
                >
                  <span className="facet-num">{cls}</span>
                  <span>{getShortClassLabel(cls, lang)}</span>
                  <span className="facet-count">{count}</span>
                </button>
              ))}
            </div>
          )}

          {response.results.length === 0 ? (
            <div className="card card-pad" style={{ textAlign: 'center', padding: '36px 20px' }}>
              <strong style={{ display: 'block', fontSize: 15, marginBottom: 6 }}>
                {t.nothingFoundTitle(response.query)}
              </strong>
              <p style={{ margin: '0 auto 16px', maxWidth: 500, color: 'var(--text-secondary)', fontSize: 13 }}>
                {t.nothingFoundHint}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                {classFilter !== 'all' && (
                  <button type="button" className="btn-secondary" onClick={() => onClassFilterChange('all')}>
                    {t.searchAll44Btn}
                  </button>
                )}
                {exactPhrase && (
                  <button type="button" className="btn-secondary" onClick={() => onExactPhraseChange(false)}>
                    {t.disableExactBtn}
                  </button>
                )}
                {!useSynonyms && (
                  <button type="button" className="btn-secondary" onClick={() => onUseSynonymsChange(true)}>
                    {t.enableSynBtn}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="results-list">
                {response.results.slice(0, visibleLimit).map(renderResultCard)}
              </div>

              {response.results.length > visibleLimit && (
                <div style={{ textAlign: 'center', paddingTop: 6 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setVisibleLimit((v) => v + 50)}
                  >
                    {t.showMoreBtn(
                      Math.min(50, response.results.length - visibleLimit),
                      response.results.length - visibleLimit,
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
