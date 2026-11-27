import React from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  FolderTree,
  ShieldCheck,
  Tag,
  X,
  ZoomIn,
} from 'lucide-react';
import { AncestorStep, ClassItem } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';
import {
  formatFullDesignation,
  formatPaddedCode,
  getLevelLabel,
  splitCodeDigits,
} from '../utils/codeFormat';
import { localizeEskdText } from '../utils/ukrainizer';

interface CodeInspectorProps {
  lang: Lang;
  selectedCode: string | null;
  item: ClassItem | null;
  classFile: string | null;
  ancestors: AncestorStep[];
  loading: boolean;
  isBookmarked: boolean;
  onToggleBookmark: (code: string) => void;
  onClearSelection?: () => void;
  orgPrefix: string;
  onOrgPrefixChange: (v: string) => void;
  serialNum: string;
  onSerialNumChange: (v: string) => void;
  onCopy: (text: string, label: string) => void;
  onJumpToCode: (code: string, switchToBrowser?: boolean) => void;
  onOpenLightbox: (src: string, caption: string) => void;
  bookmarks: string[];
  recentCodes: string[];
  getShortDesc: (code: string) => string;
}

export const CodeInspector: React.FC<CodeInspectorProps> = ({
  lang,
  selectedCode,
  item,
  classFile,
  ancestors,
  loading,
  isBookmarked,
  onToggleBookmark,
  onClearSelection,
  orgPrefix,
  onOrgPrefixChange,
  serialNum,
  onSerialNumChange,
  onCopy,
  onJumpToCode,
  onOpenLightbox,
  bookmarks,
  recentCodes,
  getShortDesc,
}) => {
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const t = UI_STRINGS[lang];

  const handleCopy = (val: string, label: string, key: string) => {
    onCopy(val, label);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1400);
  };

  if (!selectedCode) {
    return (
      <aside className="inspector-sticky">
        <div className="inspector-card">
          <div className="inspector-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--emerald)" />
              <strong>{t.inspectorEmptyTitle}</strong>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {t.inspectorEmptyHint}
            </p>
          </div>
          <div className="inspector-body">
            {bookmarks.length > 0 && (
              <div>
                <div className="inspector-section-title">
                  <Bookmark size={13} /> {t.inspectorBookmarks(bookmarks.length)}
                </div>
                <div className="saved-bar">
                  {bookmarks.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="saved-chip"
                      onClick={() => onJumpToCode(c)}
                      title={getShortDesc(c)}
                    >
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {formatPaddedCode(c)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {recentCodes.length > 0 && (
              <div>
                <div className="inspector-section-title">{t.inspectorRecent}</div>
                <div className="chain-timeline">
                  {recentCodes.slice(0, 5).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="chain-step"
                      onClick={() => onJumpToCode(c)}
                    >
                      <span className="chain-step-code">{formatPaddedCode(c)}</span>
                      <span className="chain-step-desc">{getShortDesc(c)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="provenance-box">
              <strong>{t.accuracyGuaranteeTitle}</strong>
              <span>{t.accuracyGuaranteeText}</span>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const digits = splitCodeDigits(selectedCode, lang);
  const levelName = getLevelLabel(selectedCode.length, lang);
  const fullDesig = formatFullDesignation(selectedCode, orgPrefix, serialNum);

  return (
    <aside className="inspector-sticky">
      <div className="inspector-card">
        <div className="inspector-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="level-pill">{levelName}</span>
              <span className="mono" style={{ fontWeight: 800, fontSize: 17 }}>
                {formatPaddedCode(selectedCode)}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => onToggleBookmark(selectedCode)}
                title={isBookmarked ? t.removeBookmark : t.addBookmark}
                style={
                  isBookmarked
                    ? { background: 'var(--amber-bg)', borderColor: 'var(--amber-border)', color: 'var(--amber)' }
                    : undefined
                }
              >
                <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleCopy(selectedCode, `${t.codeLabelPrefix} ${selectedCode}`, 'code')}
              >
                {copiedKey === 'code' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedKey === 'code' ? t.copiedShort : t.copyBtn}</span>
              </button>
              {onClearSelection && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={onClearSelection}
                  title={t.closeCard}
                  aria-label={t.closeCard}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="digit-grid">
            {digits.map((d, idx) => (
              <div key={idx} className={`digit-cell ${d.filled ? 'filled' : ''}`}>
                <span className="digit-val">{d.text}</span>
                <span className="digit-lbl">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="inspector-body">
          {loading ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              {t.loadingClass(selectedCode.slice(0, 2))}
            </div>
          ) : (
            <>
              {item?.i && (
                <div>
                  <div className="inspector-section-title">
                    <ZoomIn size={13} /> {t.officialSketch(selectedCode)}
                  </div>
                  <div
                    className="sketch-preview-box"
                    onClick={() =>
                      onOpenLightbox(
                        item.i!,
                        `${formatPaddedCode(selectedCode)} — ${localizeEskdText(item.d, lang, selectedCode)}`,
                      )
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        onOpenLightbox(
                          item.i!,
                          `${formatPaddedCode(selectedCode)} — ${localizeEskdText(item.d, lang, selectedCode)}`,
                        );
                      }
                    }}
                  >
                    <img src={item.i} alt={`${selectedCode}`} />
                    <span className="sketch-caption">{t.clickToZoomSketch}</span>
                  </div>
                </div>
              )}

              <div>
                <div className="inspector-section-title">{t.fullChainTitle}</div>
                <div className="chain-timeline">
                  {ancestors.map((step) => {
                    const isCurr = step.code === selectedCode;
                    return (
                      <button
                        key={step.code}
                        type="button"
                        className={`chain-step ${isCurr ? 'current' : ''}`}
                        onClick={() => onJumpToCode(step.code, true)}
                      >
                        <div className="chain-step-head">
                          <span className="chain-step-code">{step.rawCode}</span>
                          <span className="chain-step-lvl">{getLevelLabel(step.level, lang)}</span>
                        </div>
                        <span className="chain-step-desc">
                          {localizeEskdText(step.desc, lang, step.code)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {lang === 'uk' && item && (
                <div className="original-chm-box">
                  <strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {t.chmOriginalLabel}
                  </strong>
                  <span>{item.d}</span>
                </div>
              )}

              {item?.t && item.t.length > 0 && (
                <div>
                  <div className="inspector-section-title">
                    <Tag size={13} /> {t.apuTermsTitle}
                  </div>
                  <div className="result-abc-tags">
                    {item.t.map((term, idx) => (
                      <span key={idx} className="abc-pill">
                        {localizeEskdText(term, lang)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {item?.n && (
                <div className="audit-note-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                    <AlertTriangle size={14} color="var(--amber)" /> {t.auditNoteTitle}
                  </div>
                  <div>{item.n}</div>
                </div>
              )}

              <div>
                <div className="inspector-section-title">{t.desigTitle}</div>
                <div className="desig-box">
                  <div className="desig-inputs">
                    <input
                      type="text"
                      className="small-input"
                      maxLength={4}
                      value={orgPrefix}
                      onChange={(e) => onOrgPrefixChange(e.target.value)}
                      placeholder={t.orgCodePlaceholder}
                    />
                    <input
                      type="text"
                      className="small-input"
                      maxLength={6}
                      value={serialNum}
                      onChange={(e) => onSerialNumChange(e.target.value)}
                      placeholder={t.serialPlaceholder}
                    />
                  </div>
                  <div className="desig-preview">
                    <span>{fullDesig}</span>
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => handleCopy(fullDesig, `${t.desigLabelPrefix} ${fullDesig}`, 'desig')}
                    >
                      {copiedKey === 'desig' ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedKey === 'desig' ? t.copiedShort : t.copyBtn}</span>
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                onClick={() => onJumpToCode(selectedCode, true)}
              >
                <FolderTree size={14} />
                <span>{t.openInCatalogBtn(selectedCode.slice(0, 2))}</span>
              </button>

              <div className="provenance-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <ShieldCheck size={14} /> {t.sourceVerifiedTitle}
                </div>
                <div className="mono" style={{ fontSize: 11.5 }}>
                  {classFile || `script${selectedCode.slice(0, 2)}_den.js`} •{' '}
                  {item && item.l > 0 ? t.sourceLine(item.l) : t.sourceRestoredHeader}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {bookmarks.length > 0 && (
        <div className="card" style={{ padding: '12px 14px' }}>
          <div className="inspector-section-title" style={{ marginBottom: 8 }}>
            <Bookmark size={13} /> {t.inspectorBookmarks(bookmarks.length)}
          </div>
          <div className="saved-bar">
            {bookmarks.map((c) => (
              <button
                key={c}
                type="button"
                className="saved-chip"
                onClick={() => onJumpToCode(c)}
                title={getShortDesc(c)}
              >
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  {formatPaddedCode(c)}
                </span>
                <ExternalLink size={11} color="var(--text-muted)" />
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
