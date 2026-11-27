import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  FileText,
  FolderTree,
  ListOrdered,
  Monitor,
  Moon,
  Search,
  Shapes,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ActiveTab, MetaData } from '../types';
import { Lang, ThemeMode, UI_STRINGS } from '../i18n/translations';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  meta: MetaData | null;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onOpenAudit: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  meta,
  lang,
  onLangChange,
  themeMode,
  onCycleTheme,
  onOpenAudit,
}) => {
  const [docsOpen, setDocsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const t = UI_STRINGS[lang];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDocsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isDocActive = activeTab === 'glossary' || activeTab === 'pz' || activeTab === 'vv';
  const docTabs: Array<{ id: ActiveTab; title: string; sub: string; icon: React.ReactNode }> = [
    { id: 'glossary', title: t.docGlossaryTitle, sub: t.docGlossarySub, icon: <Shapes size={16} /> },
    { id: 'pz', title: t.docPzTitle, sub: t.docPzSub, icon: <BookOpen size={16} /> },
    { id: 'vv', title: t.docVvTitle, sub: t.docVvSub, icon: <FileText size={16} /> },
  ];

  const locale = lang === 'ru' ? 'ru-RU' : 'uk-UA';

  return (
    <header className="top-header">
      <div className="header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onTabChange('search')}
          title={t.brandTooltip}
        >
          <span className="brand-badge">{lang === 'ru' ? 'ЕСКД' : 'ЄСКД'}</span>
          <span className="brand-title">{t.brandTitle}</span>
        </button>

        <nav className="nav-segmented" aria-label="Навігація класифікатора">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'search' ? 'active' : ''}`}
            onClick={() => onTabChange('search')}
          >
            <Search size={15} />
            <span>{t.navSearch}</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
            onClick={() => onTabChange('browse')}
          >
            <FolderTree size={15} />
            <span>{t.navCatalog}</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'abc' ? 'active' : ''}`}
            onClick={() => onTabChange('abc')}
          >
            <ListOrdered size={15} />
            <span>{t.navAbc}</span>
          </button>

          <div className="docs-dropdown-wrap" ref={menuRef}>
            <button
              type="button"
              className={`nav-tab ${isDocActive ? 'active' : ''}`}
              onClick={() => setDocsOpen((v) => !v)}
              aria-expanded={docsOpen}
            >
              <BookOpen size={15} />
              <span>{t.navDocs}</span>
              <ChevronDown size={14} style={{ opacity: 0.7 }} />
            </button>

            {docsOpen && (
              <div className="docs-dropdown-menu" role="menu">
                {docTabs.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="menuitem"
                    className={`docs-menu-item ${activeTab === d.id ? 'active' : ''}`}
                    onClick={() => {
                      onTabChange(d.id);
                      setDocsOpen(false);
                    }}
                  >
                    {d.icon}
                    <span>
                      <span className="docs-menu-title">{d.title}</span>
                      <span className="docs-menu-sub">{d.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="header-actions">
          {meta && (
            <button
              type="button"
              className="verify-pill"
              onClick={onOpenAudit}
              title={t.verifyPillTooltip}
            >
              <ShieldCheck size={15} />
              <span>{t.verifyPill(meta.stats.uniqueCodes.toLocaleString(locale))}</span>
            </button>
          )}

          <div className="lang-toggle" role="group" aria-label={t.langSwitchTitle} title={t.langSwitchTitle}>
            <button
              type="button"
              className={`lang-btn ${lang === 'uk' ? 'active' : ''}`}
              onClick={() => onLangChange('uk')}
            >
              UA
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'ru' ? 'active' : ''}`}
              onClick={() => onLangChange('ru')}
            >
              RU
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onCycleTheme}
            title={t.themeTooltip(themeMode)}
            aria-label={t.themeTooltip(themeMode)}
          >
            {themeMode === 'system' ? (
              <Monitor size={16} />
            ) : themeMode === 'light' ? (
              <Sun size={16} />
            ) : (
              <Moon size={16} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
