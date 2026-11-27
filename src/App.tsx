import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import {
  AbcEntry,
  ActiveTab,
  ClassData,
  DocData,
  GlossaryItem,
  MetaData,
  RawSearchRow,
} from './types';
import { Lang, ThemeMode, UI_STRINGS } from './i18n/translations';
import { EskdSearchEngine } from './utils/searchEngine';
import { formatPaddedCode, getLevelLabel } from './utils/codeFormat';
import { localizeEskdText } from './utils/ukrainizer';
import { Header } from './components/Header';
import { SearchView } from './components/SearchView';
import { ClassifierBrowser } from './components/ClassifierBrowser';
import { CodeInspector } from './components/CodeInspector';
import { AbcIndexView } from './components/AbcIndexView';
import { GlossaryView } from './components/GlossaryView';
import { DocReaderView } from './components/DocReaderView';
import { AuditModal } from './components/AuditModal';
import { ImageLightbox } from './components/ImageLightbox';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [lang, setLang] = useState<Lang>(() => readStorage<Lang>('eskd_lang', 'uk'));
  // Default theme ALWAYS follows OS system preference until user cycles manually!
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    readStorage<ThemeMode>('eskd_theme_mode', 'system'),
  );
  const [systemPref, setSystemPref] = useState<'light' | 'dark'>(() => getSystemTheme());

  const t = UI_STRINGS[lang];
  const resolvedTheme: 'light' | 'dark' = themeMode === 'system' ? systemPref : themeMode;

  const [meta, setMeta] = useState<MetaData | null>(null);
  const engineRef = useRef<EskdSearchEngine>(new EskdSearchEngine());
  const [indexReady, setIndexReady] = useState(false);

  const classCacheRef = useRef<Map<string, ClassData>>(new Map());
  const [activeClass, setActiveClass] = useState<string | null>(null);
  const [activeClassData, setActiveClassData] = useState<ClassData | null>(null);
  const [loadingClass, setLoadingClass] = useState(false);

  const [abcData, setAbcData] = useState<AbcEntry[] | null>(null);
  const [loadingAbc, setLoadingAbc] = useState(false);

  const [glossaryData, setGlossaryData] = useState<GlossaryItem[] | null>(null);
  const [loadingGlossary, setLoadingGlossary] = useState(false);

  const [vvDoc, setVvDoc] = useState<DocData | null>(null);
  const [pzDoc, setPzDoc] = useState<DocData | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);

  // Search state
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'leaves' | 'groups'>('all');
  const [hasImageOnly, setHasImageOnly] = useState(false);
  const [useSynonyms, setUseSynonyms] = useState(true);
  const [exactPhrase, setExactPhrase] = useState(false);

  // Selection & Inspector state
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [focusCode, setFocusCode] = useState<string | null>(null);
  const [inspectorClassData, setInspectorClassData] = useState<ClassData | null>(null);
  const [loadingInspector, setLoadingInspector] = useState(false);

  // User tools state
  const [orgPrefix, setOrgPrefix] = useState<string>(() => readStorage('eskd_org', ''));
  const [serialNum, setSerialNum] = useState<string>(() => readStorage('eskd_serial', '001'));
  const [bookmarks, setBookmarks] = useState<string[]>(() => readStorage('eskd_bookmarks', []));
  const [recentCodes, setRecentCodes] = useState<string[]>(() => readStorage('eskd_recent', []));

  const [auditOpen, setAuditOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Live system color-scheme listener
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPref(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Apply resolved theme & persist themeMode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    try {
      localStorage.setItem('eskd_theme_mode', JSON.stringify(themeMode));
    } catch {
      /* ignore */
    }
  }, [resolvedTheme, themeMode]);

  // Apply language attribute, title & persist
  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.title =
      lang === 'ru' ? 'Классификатор ЕСКД — Веб-справочник' : 'Класифікатор ЄСКД — Веб-довідник';
    try {
      localStorage.setItem('eskd_lang', JSON.stringify(lang));
    } catch {
      /* ignore */
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('eskd_org', JSON.stringify(orgPrefix));
      localStorage.setItem('eskd_serial', JSON.stringify(serialNum));
    } catch {
      /* ignore */
    }
  }, [orgPrefix, serialNum]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system';
      const labels = UI_STRINGS[lang];
      showToast(next === 'system' ? labels.themeAuto : next === 'light' ? labels.themeLight : labels.themeDark);
      return next;
    });
  }, [lang, showToast]);

  const copyToClipboard = useCallback(
    async (text: string, label: string) => {
      const msg = UI_STRINGS[lang].copiedToast(label);
      try {
        await navigator.clipboard.writeText(text);
        showToast(msg);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(msg);
      }
    },
    [lang, showToast],
  );

  const loadClassData = useCallback(async (clsCode: string): Promise<ClassData | null> => {
    const cached = classCacheRef.current.get(clsCode);
    if (cached) return cached;
    try {
      const res = await fetch(`data/classes/${clsCode}.json`);
      if (!res.ok) return null;
      const data = (await res.json()) as ClassData;
      classCacheRef.current.set(clsCode, data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('data/meta.json')
      .then((r) => r.json())
      .then((m: MetaData) => {
        if (!cancelled) setMeta(m);
      })
      .catch(console.error);

    fetch('data/search_index.json')
      .then((r) => r.json())
      .then((rows: RawSearchRow[]) => {
        if (cancelled) return;
        engineRef.current.loadFromRaw(rows);
        setIndexReady(true);
      })
      .catch(console.error);

    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      const params = new URLSearchParams(hash);
      const hc = params.get('code');
      const hq = params.get('q');
      if (hq) setQuery(hq);
      if (hc && /^\d{2,6}$/.test(hc)) {
        setSelectedCode(hc);
      }
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedCode) {
      setInspectorClassData(null);
      return;
    }
    const cls = selectedCode.slice(0, 2);
    try {
      window.history.replaceState(null, '', `#code=${selectedCode}`);
    } catch {
      /* ignore */
    }
    setRecentCodes((prev) => {
      const next = [selectedCode, ...prev.filter((x) => x !== selectedCode)].slice(0, 12);
      try {
        localStorage.setItem('eskd_recent', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

    const cached = classCacheRef.current.get(cls);
    if (cached) {
      setInspectorClassData(cached);
      setLoadingInspector(false);
      return;
    }

    let cancelled = false;
    setLoadingInspector(true);
    loadClassData(cls).then((data) => {
      if (!cancelled) {
        setInspectorClassData(data);
        setLoadingInspector(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedCode, loadClassData]);

  useEffect(() => {
    if (!activeClass) {
      setActiveClassData(null);
      return;
    }
    const cached = classCacheRef.current.get(activeClass);
    if (cached) {
      setActiveClassData(cached);
      setLoadingClass(false);
      return;
    }
    let cancelled = false;
    setLoadingClass(true);
    loadClassData(activeClass).then((data) => {
      if (!cancelled) {
        setActiveClassData(data);
        setLoadingClass(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeClass, loadClassData]);

  useEffect(() => {
    if (activeTab === 'abc' && !abcData && !loadingAbc) {
      setLoadingAbc(true);
      fetch('data/abc.json')
        .then((r) => r.json())
        .then((d: AbcEntry[]) => setAbcData(d))
        .finally(() => setLoadingAbc(false));
    } else if (activeTab === 'glossary' && !glossaryData && !loadingGlossary) {
      setLoadingGlossary(true);
      fetch('data/glossary.json')
        .then((r) => r.json())
        .then((d: GlossaryItem[]) => setGlossaryData(d))
        .finally(() => setLoadingGlossary(false));
    } else if (activeTab === 'vv' && !vvDoc && !loadingDoc) {
      setLoadingDoc(true);
      fetch('data/docs_vv.json')
        .then((r) => r.json())
        .then((d: DocData) => setVvDoc(d))
        .finally(() => setLoadingDoc(false));
    } else if (activeTab === 'pz' && !pzDoc && !loadingDoc) {
      setLoadingDoc(true);
      fetch('data/docs_pz.json')
        .then((r) => r.json())
        .then((d: DocData) => setPzDoc(d))
        .finally(() => setLoadingDoc(false));
    }
  }, [activeTab, abcData, loadingAbc, glossaryData, loadingGlossary, vvDoc, pzDoc, loadingDoc]);

  const searchResponse = useMemo(() => {
    if (!indexReady) {
      return {
        query,
        isCodeQuery: false,
        extractedCode: null,
        totalMatches: 0,
        results: [],
        classCounts: {},
        expansions: [],
        elapsedMs: 0,
      };
    }
    return engineRef.current.search(query, {
      classFilter,
      levelFilter,
      hasImageOnly,
      useSynonyms,
      exactPhrase,
      limit: 250,
    });
  }, [indexReady, query, classFilter, levelFilter, hasImageOnly, useSynonyms, exactPhrase]);

  useEffect(() => {
    if (
      activeTab === 'search' &&
      searchResponse.isCodeQuery &&
      searchResponse.results.length > 0 &&
      searchResponse.results[0].matchKind === 'exact_code'
    ) {
      setSelectedCode(searchResponse.results[0].node.code);
    }
  }, [activeTab, searchResponse.isCodeQuery, searchResponse.results]);

  const inspectorItem = useMemo(() => {
    if (!selectedCode || !inspectorClassData) return null;
    return inspectorClassData.items.find((it) => it.c === selectedCode) || null;
  }, [selectedCode, inspectorClassData]);

  const inspectorAncestors = useMemo(() => {
    if (!selectedCode) return [];
    if (inspectorClassData) {
      const steps = [];
      for (let len = 2; len <= selectedCode.length; len++) {
        const prefix = selectedCode.slice(0, len);
        const found = inspectorClassData.items.find((it) => it.c === prefix);
        if (found) {
          steps.push({
            code: found.c,
            rawCode: found.r,
            level: found.c.length,
            levelLabel: getLevelLabel(found.c.length, lang),
            desc: found.d,
          });
        }
      }
      return steps;
    }
    if (indexReady) {
      return engineRef.current.getAncestors(selectedCode, true);
    }
    return [];
  }, [selectedCode, inspectorClassData, indexReady, lang]);

  const getShortDesc = useCallback(
    (code: string): string => {
      if (indexReady) {
        const n = engineRef.current.getNode(code);
        if (n) return localizeEskdText(n.desc, lang, n.code);
      }
      return formatPaddedCode(code);
    },
    [indexReady, lang],
  );

  const toggleBookmark = useCallback((code: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(code)
        ? prev.filter((x) => x !== code)
        : [code, ...prev].slice(0, 40);
      try {
        localStorage.setItem('eskd_bookmarks', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const handleJumpToCode = useCallback((code: string, switchToBrowser = false) => {
    const clean = code.replace(/\D/g, '');
    if (clean.length < 2) return;
    setSelectedCode(clean);
    if (switchToBrowser) {
      setActiveClass(clean.slice(0, 2));
      setFocusCode(clean);
      setActiveTab('browse');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectClassBrowse = useCallback((cls: string | null) => {
    setActiveClass(cls);
    setFocusCode(cls);
    if (cls) {
      setSelectedCode(cls);
      setActiveTab('browse');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleDrillToCode = useCallback((code: string) => {
    setFocusCode(code);
    setSelectedCode(code);
  }, []);

  const isSearchHeroOnly = activeTab === 'search' && query.trim() === '' && !selectedCode;
  const isCatalogOverviewOnly = activeTab === 'browse' && !activeClass && !selectedCode;
  const showInspectorSidebar =
    (activeTab === 'search' && !isSearchHeroOnly) ||
    (activeTab === 'browse' && !isCatalogOverviewOnly) ||
    activeTab === 'abc';

  const containerClass = isSearchHeroOnly
    ? 'workspace-container hero-centered'
    : showInspectorSidebar
      ? 'workspace-container'
      : 'workspace-container full-width';

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        meta={meta}
        lang={lang}
        onLangChange={setLang}
        themeMode={themeMode}
        onCycleTheme={cycleTheme}
        onOpenAudit={() => setAuditOpen(true)}
      />

      <main className={containerClass}>
        {activeTab === 'search' && (
          <SearchView
            meta={meta}
            lang={lang}
            indexReady={indexReady}
            query={query}
            onQueryChange={setQuery}
            classFilter={classFilter}
            onClassFilterChange={setClassFilter}
            levelFilter={levelFilter}
            onLevelFilterChange={setLevelFilter}
            hasImageOnly={hasImageOnly}
            onHasImageOnlyChange={setHasImageOnly}
            useSynonyms={useSynonyms}
            onUseSynonymsChange={setUseSynonyms}
            exactPhrase={exactPhrase}
            onExactPhraseChange={setExactPhrase}
            response={searchResponse}
            selectedCode={selectedCode}
            onSelectCode={(c) => setSelectedCode(c)}
            onOpenInBrowser={(c) => handleJumpToCode(c, true)}
            onSelectClassBrowse={(cls) => handleSelectClassBrowse(cls)}
            onCopy={copyToClipboard}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
            bookmarks={bookmarks}
            recentCodes={recentCodes}
            getShortDesc={getShortDesc}
          />
        )}

        {activeTab === 'browse' && (
          <ClassifierBrowser
            meta={meta}
            lang={lang}
            activeClass={activeClass}
            classData={activeClassData}
            loadingClass={loadingClass}
            focusCode={focusCode}
            selectedCode={selectedCode}
            onSelectClass={handleSelectClassBrowse}
            onDrillToCode={handleDrillToCode}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
          />
        )}

        {activeTab === 'abc' && (
          <AbcIndexView
            meta={meta}
            lang={lang}
            abcEntries={abcData}
            loading={loadingAbc}
            onSelectCode={(c) => setSelectedCode(c)}
            getShortDesc={getShortDesc}
          />
        )}

        {activeTab === 'glossary' && (
          <GlossaryView
            lang={lang}
            items={glossaryData}
            loading={loadingGlossary}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
          />
        )}

        {activeTab === 'pz' && (
          <DocReaderView
            lang={lang}
            title={t.pzDocTitle}
            subtitle={t.pzDocSubtitle}
            doc={pzDoc}
            loading={loadingDoc}
            onJumpToCode={(c) => handleJumpToCode(c, true)}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
          />
        )}

        {activeTab === 'vv' && (
          <DocReaderView
            lang={lang}
            title={t.vvDocTitle}
            subtitle={t.vvDocSubtitle}
            doc={vvDoc}
            loading={loadingDoc}
            onJumpToCode={(c) => handleJumpToCode(c, true)}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
          />
        )}

        {showInspectorSidebar && (
          <CodeInspector
            lang={lang}
            selectedCode={selectedCode}
            item={inspectorItem}
            classFile={inspectorClassData?.file || null}
            ancestors={inspectorAncestors}
            loading={loadingInspector}
            isBookmarked={selectedCode ? bookmarks.includes(selectedCode) : false}
            onToggleBookmark={toggleBookmark}
            onClearSelection={() => setSelectedCode(null)}
            orgPrefix={orgPrefix}
            onOrgPrefixChange={setOrgPrefix}
            serialNum={serialNum}
            onSerialNumChange={setSerialNum}
            onCopy={copyToClipboard}
            onJumpToCode={handleJumpToCode}
            onOpenLightbox={(src, caption) => setLightbox({ src, caption })}
            bookmarks={bookmarks}
            recentCodes={recentCodes}
            getShortDesc={getShortDesc}
          />
        )}
      </main>

      {auditOpen && meta && (
        <AuditModal
          lang={lang}
          meta={meta}
          onClose={() => setAuditOpen(false)}
          onJumpToCode={(c) => handleJumpToCode(c, true)}
        />
      )}

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          caption={lightbox.caption}
          onClose={() => setLightbox(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
