import React, { useRef } from 'react';
import { DocData } from '../types';
import { Lang, UI_STRINGS } from '../i18n/translations';

interface DocReaderViewProps {
  lang: Lang;
  title: string;
  subtitle: string;
  doc: DocData | null;
  loading: boolean;
  onJumpToCode: (code: string) => void;
  onOpenLightbox: (src: string, caption: string) => void;
}

export const DocReaderView: React.FC<DocReaderViewProps> = ({
  lang,
  title,
  subtitle,
  doc,
  loading,
  onJumpToCode,
  onOpenLightbox,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const t = UI_STRINGS[lang];

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const codeBtn = target.closest('[data-code]') as HTMLElement | null;
    if (codeBtn) {
      const code = codeBtn.getAttribute('data-code');
      if (code) {
        onJumpToCode(code);
        return;
      }
    }
    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement;
      onOpenLightbox(img.getAttribute('src') || img.src, img.alt || title);
    }
  };

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading || !doc) {
    return <div className="card card-pad">{t.docLoading(title)}</div>;
  }

  return (
    <div className="main-pane">
      <div className="card card-pad">
        <strong style={{ fontSize: 16 }}>{title}</strong>
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{subtitle}</div>
      </div>

      <div className="doc-layout">
        <aside className="doc-toc">
          <div className="inspector-section-title" style={{ marginBottom: 6 }}>
            {t.tocTitle(doc.toc.length)}
          </div>
          {doc.toc.map((item) => (
            <button
              key={item.id}
              type="button"
              className="doc-toc-link"
              style={{ paddingLeft: item.level >= 4 ? 18 : 8 }}
              onClick={() => scrollToHeading(item.id)}
            >
              {item.title}
            </button>
          ))}
        </aside>

        <article
          ref={contentRef}
          className="doc-content"
          onClick={handleContentClick}
          dangerouslySetInnerHTML={{ __html: doc.html }}
        />
      </div>
    </div>
  );
};
