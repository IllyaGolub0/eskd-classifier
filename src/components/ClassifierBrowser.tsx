import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Box,
  ChevronRight,
  Cog,
  Factory,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  List,
  Search,
  Truck,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { ClassData, ClassItem, MetaData } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';
import { formatPaddedCode, getLevelLabel } from '../utils/codeFormat';
import { getShortClassLabel } from '../utils/classLabels';
import { localizeEskdText } from '../utils/ukrainizer';
import { normalizeText } from '../utils/synonyms';

interface ClassifierBrowserProps {
  meta: MetaData | null;
  lang: Lang;
  activeClass: string | null;
  classData: ClassData | null;
  loadingClass: boolean;
  focusCode: string | null;
  selectedCode: string | null;
  onSelectClass: (cls: string | null) => void;
  onDrillToCode: (code: string) => void;
  onOpenLightbox: (src: string, caption: string) => void;
}

const DOMAIN_ICONS: Record<string, React.ReactNode> = {
  instruments: <Activity size={17} />,
  details: <Cog size={17} />,
  electrical: <Zap size={17} />,
  mechanical: <Wrench size={17} />,
  transport: <Truck size={17} />,
  industrial: <Factory size={17} />,
  general: <Box size={17} />,
};

export const ClassifierBrowser: React.FC<ClassifierBrowserProps> = ({
  meta,
  lang,
  activeClass,
  classData,
  loadingClass,
  focusCode,
  selectedCode,
  onSelectClass,
  onDrillToCode,
  onOpenLightbox,
}) => {
  const [localFilter, setLocalFilter] = useState('');
  const [hoveredSketch, setHoveredSketch] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'both' | 'list' | 'grid'>('both');
  const t = UI_STRINGS[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'uk-UA';

  const itemMap = useMemo(() => {
    const m = new Map<string, ClassItem>();
    classData?.items.forEach((it) => m.set(it.c, it));
    return m;
  }, [classData]);

  const effectiveFocus =
    focusCode && activeClass && focusCode.startsWith(activeClass) ? focusCode : activeClass;

  const { visibleNodes, parentForSiblings, currentPickingLen } = useMemo(() => {
    if (!classData || !effectiveFocus) {
      return { visibleNodes: [] as ClassItem[], parentForSiblings: null as string | null, currentPickingLen: 3 };
    }
    const q = normalizeText(localFilter);
    if (q.length >= 2) {
      const matches = classData.items.filter((it) => {
        const ukDesc = localizeEskdText(it.d, 'uk', it.c);
        const hay = normalizeText(it.d + ' ' + ukDesc + ' ' + it.c + ' ' + (it.t ? it.t.join(' ') : ''));
        return hay.includes(q);
      });
      return { visibleNodes: matches.slice(0, 200), parentForSiblings: null, currentPickingLen: effectiveFocus.length };
    }

    const curr = itemMap.get(effectiveFocus);
    const parentCode =
      curr && curr.ch > 0
        ? effectiveFocus
        : effectiveFocus.length > 2
          ? effectiveFocus.slice(0, -1)
          : effectiveFocus;
    const targetLen = parentCode.length + 1;
    const kids = classData.items.filter(
      (it) => it.c.length === targetLen && it.c.startsWith(parentCode),
    );
    return {
      visibleNodes: kids,
      parentForSiblings: curr && curr.ch === 0 ? parentCode : null,
      currentPickingLen: targetLen,
    };
  }, [classData, effectiveFocus, itemMap, localFilter]);

  const sketches = useMemo(() => visibleNodes.filter((it) => Boolean(it.i)), [visibleNodes]);

  if (!meta) {
    return <div className="card card-pad">{t.loadingCatalog}</div>;
  }

  return (
    <div className="main-pane">
      <div className="class-strip">
        <button
          type="button"
          className={`class-num-btn ${activeClass === null ? 'active' : ''}`}
          style={{ padding: '0 10px' }}
          onClick={() => {
            setLocalFilter('');
            onSelectClass(null);
          }}
        >
          {t.all44Btn}
        </button>
        {meta.classes.map((c) => (
          <button
            key={c.code}
            type="button"
            className={`class-num-btn ${activeClass === c.code ? 'active' : ''} ${c.images > 0 ? 'has-sketch' : ''}`}
            title={`${c.code} — ${getShortClassLabel(c.code, lang)} (${localizeEskdText(c.title, lang, c.code)})`}
            onClick={() => {
              setLocalFilter('');
              onSelectClass(c.code);
            }}
          >
            {c.code}
          </button>
        ))}
      </div>

      {!activeClass ? (
        <div className="domains-grid">
          {meta.groups.map((grp) => (
            <section key={grp.id} className="domain-launch-card">
              <div className="domain-card-head">
                <span className="domain-icon-wrap">{DOMAIN_ICONS[grp.id] || <Box size={17} />}</span>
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
                      onClick={() => onSelectClass(cm.code)}
                      title={`${localizeEskdText(cm.title, lang, cm.code)} (${cm.total.toLocaleString(locale)})`}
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
      ) : loadingClass || !classData ? (
        <div className="card card-pad" style={{ color: 'var(--text-secondary)' }}>
          {t.loadingClass(activeClass)}
        </div>
      ) : (
        <div className="main-pane">
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setLocalFilter('');
                    onSelectClass(null);
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>{t.allClassesBtn}</span>
                </button>
                <div>
                  <strong style={{ fontSize: 15 }}>
                    {t.classLabel(activeClass)} — {getShortClassLabel(activeClass, lang)}
                  </strong>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {t.positionsCount(classData.stats.total.toLocaleString(locale))}
                    {classData.stats.images > 0 ? ` • ${t.sketchesCount(classData.stats.images)}` : ''}
                  </div>
                </div>
              </div>

              <div className="search-input-row" style={{ padding: '2px 10px', borderWidth: 1, flex: '1 1 220px', maxWidth: 340 }}>
                <Search size={15} color="var(--text-muted)" />
                <input
                  type="text"
                  className="search-input"
                  style={{ fontSize: 13.5, padding: '5px 0' }}
                  value={localFilter}
                  onChange={(e) => setLocalFilter(e.target.value)}
                  placeholder={t.filterInsideClass(activeClass)}
                />
                {localFilter && (
                  <button
                    type="button"
                    className="clear-btn"
                    style={{ width: 22, height: 22 }}
                    onClick={() => setLocalFilter('')}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {classData.note && (
              <div className="info-strip synonym">
                <Info size={15} color="var(--accent)" />
                <span>
                  {lang === 'ru'
                    ? 'Класс 36 (script36_den.js) присутствовал в CHM-архиве (отключен в старом меню, без АПУ), полностью проверен и включен в базу.'
                    : classData.note}
                </span>
              </div>
            )}

            <div className="stepper-bar">
              {t.stepLabels.map((step) => {
                const locked = effectiveFocus && effectiveFocus.length >= step.len;
                const node = locked ? itemMap.get(effectiveFocus.slice(0, step.len)) : null;
                const isPickingNow = !localFilter && currentPickingLen === step.len;
                const clsState = node ? 'done' : isPickingNow ? 'current' : 'upcoming';
                const nodeDesc = node ? localizeEskdText(node.d, lang, node.c) : '';

                return (
                  <button
                    key={step.len}
                    type="button"
                    disabled={!node}
                    className={`step-card ${clsState}`}
                    onClick={() => {
                      if (node) {
                        setLocalFilter('');
                        onDrillToCode(node.c);
                      }
                    }}
                    title={node ? `${node.r}: ${nodeDesc}` : step.placeholder}
                  >
                    <div className="step-head">
                      <span className="step-num">
                        {step.num} · {step.label}
                      </span>
                      <span className="step-code">{node ? node.r : '······'}</span>
                    </div>
                    <span className="step-desc">
                      {node ? nodeDesc : isPickingNow ? `${step.placeholder} ${t.chooseBelowSuffix}` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
              {localFilter.trim().length >= 2
                ? t.foundInClass(activeClass, visibleNodes.length)
                : parentForSiblings
                  ? t.allTypesInSubgroup(formatPaddedCode(parentForSiblings), visibleNodes.length)
                  : t.chooseLevel(getLevelLabel(currentPickingLen, lang).toLowerCase(), visibleNodes.length)}
            </span>

            {sketches.length > 0 && (
              <div className="pill-group" role="group">
                <button
                  type="button"
                  className={`seg-pill ${viewMode === 'both' ? 'active' : ''}`}
                  onClick={() => setViewMode('both')}
                >
                  {t.viewBoth}
                </button>
                <button
                  type="button"
                  className={`seg-pill ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid size={12} style={{ marginRight: 4, verticalAlign: -1 }} />
                  {t.viewGrid(sketches.length)}
                </button>
                <button
                  type="button"
                  className={`seg-pill ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <List size={12} style={{ marginRight: 4, verticalAlign: -1 }} />
                  {t.viewList}
                </button>
              </div>
            )}
          </div>

          {sketches.length > 0 && viewMode === 'grid' && (
            <div className="sketch-gallery">
              {sketches.map((sk) => {
                const sd = localizeEskdText(sk.d, lang, sk.c);
                return (
                  <button
                    key={sk.c}
                    type="button"
                    className={`sketch-tile ${selectedCode === sk.c || hoveredSketch === sk.c ? 'selected' : ''}`}
                    onClick={() => onDrillToCode(sk.c)}
                    onDoubleClick={() => onOpenLightbox(sk.i!, `${sk.r} — ${sd}`)}
                    onMouseEnter={() => setHoveredSketch(sk.c)}
                    onMouseLeave={() => setHoveredSketch(null)}
                  >
                    <img src={sk.i} alt={`${sk.c}`} loading="lazy" />
                    <span className="sketch-tile-code">{sk.r}</span>
                    <span className="sketch-tile-desc">{sd}</span>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode !== 'grid' && (
            <div className="tree-children-list">
              {visibleNodes.length === 0 ? (
                <div style={{ padding: 20, color: 'var(--text-muted)', textAlign: 'center' }}>
                  {t.noFilteredItems}
                </div>
              ) : (
                visibleNodes.map((node) => {
                  const isSel = selectedCode === node.c || hoveredSketch === node.c;
                  return (
                    <button
                      key={node.c}
                      type="button"
                      className={`tree-row ${isSel ? 'selected' : ''}`}
                      onClick={() => {
                        setLocalFilter('');
                        onDrillToCode(node.c);
                      }}
                      onMouseEnter={() => node.i && setHoveredSketch(node.c)}
                      onMouseLeave={() => setHoveredSketch(null)}
                    >
                      <span className="tree-row-code">{node.r}</span>
                      <span className="tree-row-desc">{localizeEskdText(node.d, lang, node.c)}</span>
                      <span className="tree-row-meta">
                        {node.i && <ImageIcon size={14} color="var(--amber)" />}
                        {node.ch > 0 && (
                          <>
                            <span>{node.ch}</span>
                            <ChevronRight size={15} />
                          </>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {sketches.length > 0 && viewMode === 'both' && (
            <div className="card card-pad">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>{t.typicalSketchesTitle(sketches.length)}</strong>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.sketchGalleryHint}</span>
              </div>
              <div className="sketch-gallery">
                {sketches.map((sk) => {
                  const sd = localizeEskdText(sk.d, lang, sk.c);
                  return (
                    <button
                      key={sk.c}
                      type="button"
                      className={`sketch-tile ${selectedCode === sk.c || hoveredSketch === sk.c ? 'selected' : ''}`}
                      onClick={() => onDrillToCode(sk.c)}
                      onDoubleClick={() => onOpenLightbox(sk.i!, `${sk.r} — ${sd}`)}
                      onMouseEnter={() => setHoveredSketch(sk.c)}
                      onMouseLeave={() => setHoveredSketch(null)}
                    >
                      <img src={sk.i} alt={`${sk.c}`} loading="lazy" />
                      <span className="sketch-tile-code">{sk.r}</span>
                      <span className="sketch-tile-desc">{sd}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
