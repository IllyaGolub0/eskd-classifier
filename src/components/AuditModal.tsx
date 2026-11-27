import React, { useEffect } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { MetaData } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';

interface AuditModalProps {
  lang: Lang;
  meta: MetaData;
  onClose: () => void;
  onJumpToCode: (code: string) => void;
}

export const AuditModal: React.FC<AuditModalProps> = ({ lang, meta, onClose, onJumpToCode }) => {
  const t = UI_STRINGS[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'uk-UA';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={22} color="var(--emerald)" />
            <div>
              <strong style={{ fontSize: 16 }}>{t.auditTitle}</strong>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.auditSubtitle}</div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="audit-stats-grid">
            <div className="stat-tile">
              <div className="stat-val">{meta.stats.classes}</div>
              <div className="stat-lbl">{t.auditClasses}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-val">{meta.stats.uniqueCodes.toLocaleString(locale)}</div>
              <div className="stat-lbl">{t.auditUniqueCodes}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-val" style={{ color: 'var(--emerald)' }}>
                {meta.stats.duplicatesAfterClean}
              </div>
              <div className="stat-lbl">{t.auditDuplicates}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-val" style={{ color: 'var(--emerald)' }}>
                {meta.stats.orphansAfterClean}
              </div>
              <div className="stat-lbl">{t.auditOrphans}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-val">{meta.stats.abcTerms.toLocaleString(locale)}</div>
              <div className="stat-lbl">{t.auditAbcTerms}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-val">{meta.stats.detailImages.toLocaleString(locale)}</div>
              <div className="stat-lbl">{t.auditSketches}</div>
            </div>
          </div>

          <div className="provenance-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              <CheckCircle2 size={15} /> {t.auditChecksumTitle}
            </div>
            <div>
              {t.auditSourceFile} <strong className="mono">{meta.sourceFile}</strong>
            </div>
            <div className="mono" style={{ fontSize: 11.5, wordBreak: 'break-all' }}>
              SHA-256: {meta.sourceSha256}
            </div>
            <div>{t.auditDualCheck(meta.stats.rawRows.toLocaleString(locale))}</div>
          </div>

          <div>
            <strong style={{ display: 'block', marginBottom: 6, fontSize: 14 }}>
              {t.auditFixesTitle(meta.auditFixes.length, meta.stats.rawRows.toLocaleString(locale))}
            </strong>
            <p style={{ margin: '0 0 10px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {t.auditFixesDesc}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {meta.auditFixes.map((fix, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-subtle)',
                    fontSize: 12.5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="abc-code-btn"
                      onClick={() => {
                        onJumpToCode(fix.code.replace(/\./g, ''));
                        onClose();
                      }}
                    >
                      {fix.code}
                    </button>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {fix.file} ({t.auditRowLabel(fix.line)})
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <strong>{t.auditBefore}</strong> {fix.before}
                  </div>
                  <div style={{ color: 'var(--emerald)' }}>
                    <strong>{t.auditAfter}</strong> {fix.after}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
