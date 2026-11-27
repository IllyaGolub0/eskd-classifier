export type Lang = 'uk' | 'ru';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface UiStrings {
  brandTitle: string;
  brandTooltip: string;
  navSearch: string;
  navCatalog: string;
  navAbc: string;
  navDocs: string;
  docGlossaryTitle: string;
  docGlossarySub: string;
  docPzTitle: string;
  docPzSub: string;
  docVvTitle: string;
  docVvSub: string;
  verifyPill: (codes: string) => string;
  verifyPillTooltip: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  themeTooltip: (mode: ThemeMode) => string;
  langSwitchTitle: string;

  // Hero & Search
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  searchLoadingPlaceholder: string;
  searchIndexLoading: string;
  tryLabel: string;
  examples: string[];
  levelAll: string;
  levelLeaves: string;
  levelGroups: string;
  synChip: string;
  synChipTitle: string;
  exactPhraseChip: string;
  exactPhraseTitle: string;
  withSketchChip: string;
  withSketchTitle: string;
  fuzzyPrefix: string;
  fuzzyMid: string;
  synBannerPrefix: string;
  synDisableBtn: string;
  quickAccess: string;
  bookmarksLabel: string;
  recentLabel: string;
  codeFoundPrefix: string;
  foundLabel: string;
  foundCount: (n: string) => string;
  inClassSuffix: (cls: string, shortName: string) => string;
  msLabel: string;
  navArrowsHint: string;
  showAllClasses: (n: number) => string;
  allDomains: string;
  nothingFoundTitle: (q: string) => string;
  nothingFoundHint: string;
  searchAll44Btn: string;
  disableExactBtn: string;
  enableSynBtn: string;
  showMoreBtn: (step: number, rest: number) => string;
  copyBtn: string;
  copiedShort: string;
  openTreeTooltip: string;
  exactCodeBadge: string;
  apuBadge: string;
  apuPrefix: string;
  sketchZoomTitle: string;

  // Levels
  levelNames: Record<number, string>;

  // Domain Group Titles
  groupTitles: Record<string, string>;

  // Catalog / 5-Step Stepper
  all44Btn: string;
  allClassesBtn: string;
  classLabel: (cls: string) => string;
  positionsCount: (n: string) => string;
  sketchesCount: (n: number) => string;
  filterInsideClass: (cls: string) => string;
  loadingCatalog: string;
  loadingClass: (cls: string) => string;
  stepLabels: Array<{ len: number; num: string; label: string; placeholder: string }>;
  chooseBelowSuffix: string;
  foundInClass: (cls: string, n: number) => string;
  allTypesInSubgroup: (code: string, n: number) => string;
  chooseLevel: (lvl: string, n: number) => string;
  viewBoth: string;
  viewGrid: (n: number) => string;
  viewList: string;
  noFilteredItems: string;
  typicalSketchesTitle: (n: number) => string;
  sketchGalleryHint: string;

  // Inspector
  inspectorEmptyTitle: string;
  inspectorEmptyHint: string;
  inspectorBookmarks: (n: number) => string;
  inspectorRecent: string;
  accuracyGuaranteeTitle: string;
  accuracyGuaranteeText: string;
  addBookmark: string;
  removeBookmark: string;
  closeCard: string;
  officialSketch: (code: string) => string;
  clickToZoomSketch: string;
  fullChainTitle: string;
  chmOriginalLabel: string;
  chmOriginalBadge: string;
  apuTermsTitle: string;
  auditNoteTitle: string;
  desigTitle: string;
  orgCodePlaceholder: string;
  serialPlaceholder: string;
  openInCatalogBtn: (cls: string) => string;
  sourceVerifiedTitle: string;
  sourceLine: (line: number) => string;
  sourceRestoredHeader: string;
  copiedToast: (label: string) => string;
  codeLabelPrefix: string;
  desigLabelPrefix: string;

  // ABC Index
  abcTitle: string;
  abcSubtitle: (n: string) => string;
  abcLoading: string;
  abcAllClasses: string;
  abcSearchPlaceholder: string;
  abcAllLetters: string;
  abcShowing: (shown: string, total: string) => string;
  abcIndexOfClass: (cls: string) => string;
  abcNotInChm: string;
  abcShowMore100: string;

  // Glossary
  glossaryTitle: string;
  glossarySubtitle: (n: number) => string;
  glossaryLoading: string;
  glossarySearchPlaceholder: string;

  // Docs
  pzDocTitle: string;
  pzDocSubtitle: string;
  vvDocTitle: string;
  vvDocSubtitle: string;
  docLoading: (t: string) => string;
  tocTitle: (n: number) => string;

  // Audit Modal
  auditTitle: string;
  auditSubtitle: string;
  auditClasses: string;
  auditUniqueCodes: string;
  auditDuplicates: string;
  auditOrphans: string;
  auditAbcTerms: string;
  auditSketches: string;
  auditChecksumTitle: string;
  auditSourceFile: string;
  auditDualCheck: (rawRows: string) => string;
  auditFixesTitle: (count: number, total: string) => string;
  auditFixesDesc: string;
  auditBefore: string;
  auditAfter: string;
  auditRowLabel: (line: number) => string;
}

export const UI_STRINGS: Record<Lang, UiStrings> = {
  uk: {
    brandTitle: 'Класифікатор',
    brandTooltip: 'На головну сторінку пошуку ЄСКД',
    navSearch: 'Пошук',
    navCatalog: 'Каталог класів',
    navAbc: 'АПУ покажчик',
    navDocs: 'Довідники',
    docGlossaryTitle: 'Терміни та ескізи',
    docGlossarySub: '105 визначень і 96 схем (кл. 71–76)',
    docPzTitle: 'Ілюстрований довідник ПЗ',
    docPzSub: 'ПЗ 1.79.100 — 132 ілюстрації',
    docVvTitle: 'Вступ до ЄСКД',
    docVvSub: 'Правила класифікації 1.79.100',
    verifyPill: (c) => `${c} кодів • 0 дублів`,
    verifyPillTooltip: 'Звіт подвійної перевірки бази даних (0 дублів, 1:1 із CHM)',
    themeAuto: 'Системна тема',
    themeLight: 'Світла тема',
    themeDark: 'Темна тема',
    themeTooltip: (m) =>
      m === 'system'
        ? 'Тема: Авто (як у системі) — натисніть для світлої'
        : m === 'light'
          ? 'Тема: Світла — натисніть для темної'
          : 'Тема: Темна — натисніть для авто (системної)',
    langSwitchTitle: 'Перемкнути мову інтерфейсу та класифікатора (UA / RU)',

    heroTitle: 'Швидкий пошук коду ЄСКД',
    heroSubtitle:
      'Введіть назву приладу, деталі або позначення українською чи російською. Кожен із 79 922 кодів перевірено 1:1 за вихідним CHM із повною 5-рівневою розшифровкою.',
    searchPlaceholder: 'Наприклад: вольтметр, блок живлення, друкована плата, вал з різьбою або 411161...',
    searchLoadingPlaceholder: 'Завантаження індексу 79 922 кодів...',
    searchIndexLoading: 'Підготовка швидкого пошукового індексу по всіх 44 класах (79 922 кодів)...',
    tryLabel: 'Спробуйте:',
    examples: [
      'вольтметр',
      'осцилограф',
      'блок живлення',
      'друкована плата',
      'датчик температури',
      'датчик тиску',
      'клапан запобіжний',
      'підшипник кульковий',
      'вал ступінчастий',
      '411161',
    ],
    levelAll: 'Усі рівні',
    levelLeaves: '6-значні види',
    levelGroups: 'Групи / підгрупи',
    synChip: 'Синоніми UA↔RU',
    synChipTitle: 'Розумний пошук українськими та російськими інженерними термінами',
    exactPhraseChip: 'Точна фраза',
    exactPhraseTitle: 'Точний дослівний пошук без синонімів',
    withSketchChip: 'З ескізами',
    withSketchTitle: 'Тільки деталі (кл. 71–76) з офіційними ескізами',
    fuzzyPrefix: 'Точних збігів за',
    fuzzyMid: 'не знайдено. Показано результати для:',
    synBannerPrefix: 'Пошук ЄСКД:',
    synDisableBtn: 'Тільки точне слово',
    quickAccess: 'Швидкий доступ',
    bookmarksLabel: 'Обрані',
    recentLabel: 'Нещодавні',
    codeFoundPrefix: 'Код',
    foundLabel: 'Знайдено',
    foundCount: (n) => `${n} позицій`,
    inClassSuffix: (cls, name) => ` у класі ${cls} (${name})`,
    msLabel: 'мс',
    navArrowsHint: 'навігація ↑↓',
    showAllClasses: (n) => `Показати всі класи (${n})`,
    allDomains: 'Усі галузі',
    nothingFoundTitle: (q) => `За запитом «${q}» нічого не знайдено`,
    nothingFoundHint:
      'Спробуйте коротший корінь слова (напр. «вимір», «тиск», «реле», «манометр»), приберіть зайві слова або скиньте фільтри.',
    searchAll44Btn: 'Шукати по всіх 44 класах',
    disableExactBtn: 'Вимкнути «Точну фразу»',
    enableSynBtn: 'Увімкнути синоніми UA↔RU',
    showMoreBtn: (step, rest) => `Показати ще (${step} із ${rest} решти)`,
    copyBtn: 'Копіювати',
    copiedShort: 'OK',
    openTreeTooltip: 'Відкрити в каталозі класу',
    exactCodeBadge: 'Точний код',
    apuBadge: 'АПУ',
    apuPrefix: 'АПУ:',
    sketchZoomTitle: 'Натисніть, щоб збільшити ескіз',

    levelNames: { 2: 'Клас', 3: 'Підклас', 4: 'Група', 5: 'Підгрупа', 6: 'Вид' },
    groupTitles: {
      instruments: 'Прилади, вимірювання, електроніка та зв’язок',
      details: 'Деталі (класи 71–76 з ескізами)',
      electrical: 'Електротехніка та енергетика',
      mechanical: 'Загальномашинобудівні вузли, оснастка, арматура',
      transport: 'Транспорт та підйомно-транспортне обладнання',
      industrial: 'Промислове та технологічне обладнання',
      general: 'Тара, меблі, вироби побутового призначення',
    },

    all44Btn: 'Усі 44',
    allClassesBtn: 'Усі класи',
    classLabel: (cls) => `Клас ${cls}`,
    positionsCount: (n) => `${n} позицій`,
    sketchesCount: (n) => `${n} ескізів`,
    filterInsideClass: (cls) => `Шукати всередині класу ${cls}...`,
    loadingCatalog: 'Завантаження каталогу класів...',
    loadingClass: (cls) => `Завантаження класу ${cls}...`,
    stepLabels: [
      { len: 2, num: 'Крок 1', label: 'Клас', placeholder: 'Оберіть клас' },
      { len: 3, num: 'Крок 2', label: 'Підклас', placeholder: 'Оберіть підклас' },
      { len: 4, num: 'Крок 3', label: 'Група', placeholder: 'Оберіть групу' },
      { len: 5, num: 'Крок 4', label: 'Підгрупа', placeholder: 'Оберіть підгрупу' },
      { len: 6, num: 'Крок 5', label: 'Вид', placeholder: 'Оберіть 6-й знак' },
    ],
    chooseBelowSuffix: 'нижче ↓',
    foundInClass: (cls, n) => `Знайдено у класі ${cls}: ${n}`,
    allTypesInSubgroup: (code, n) => `Усі види у підгрупі ${code} (${n})`,
    chooseLevel: (lvl, n) => `Оберіть ${lvl} (${n})`,
    viewBoth: 'Список + Ескізи',
    viewGrid: (n) => `Ескізи (${n})`,
    viewList: 'Список',
    noFilteredItems: 'Немає позицій за поточним фільтром.',
    typicalSketchesTitle: (n) => `Ескізи типових деталей (${n})`,
    sketchGalleryHint: 'Клік — обрати код, подвійний клік — збільшити',

    inspectorEmptyTitle: 'Картка верифікації коду',
    inspectorEmptyHint:
      'Натисніть на будь-який код ліворуч (або використайте стрілки ↑↓), щоб перевірити повну 5-рівневу розшифровку, ескіз та точне джерело в CHM.',
    inspectorBookmarks: (n) => `Обрані коди (${n})`,
    inspectorRecent: 'Нещодавно переглянуті',
    accuracyGuaranteeTitle: 'Перевірка точності 1:1',
    accuracyGuaranteeText:
      'У базі 79 922 унікальних кодів і 0 дублів — жоден код не може належати двом різним приладам.',
    addBookmark: 'Додати в обрані',
    removeBookmark: 'Прибрати з обраних',
    closeCard: 'Закрити картку',
    officialSketch: (code) => `Офіційний ескіз (${code}.png)`,
    clickToZoomSketch: 'Натисніть, щоб збільшити ескіз',
    fullChainTitle: 'Повна 5-рівнева розшифровка',
    chmOriginalLabel: 'Оригінал із CHM (рос. 1:1)',
    chmOriginalBadge: 'Звірка з оригіналом',
    apuTermsTitle: 'Терміни Алфавітного покажчика (АПУ)',
    auditNoteTitle: 'Примітка аудиту CHM',
    desigTitle: 'Конструктор позначення (ГОСТ 2.201)',
    orgCodePlaceholder: 'Код орг. (АБВГ)',
    serialPlaceholder: 'Номер (001)',
    openInCatalogBtn: (cls) => `Відкрити в каталозі класу ${cls}`,
    sourceVerifiedTitle: 'Джерело перевірено 1:1',
    sourceLine: (line) => `рядок ${line}`,
    sourceRestoredHeader: 'відновлений заголовок',
    copiedToast: (label) => `Скопійовано: ${label}`,
    codeLabelPrefix: 'Код',
    desigLabelPrefix: 'Позначення',

    abcTitle: 'Алфавітно-предметний покажчик (АПУ)',
    abcSubtitle: (n) => `Офіційні назви приладів, виробів та деталей із 38 покажчиків CHM (${n} термінів)`,
    abcLoading: 'Завантаження Алфавітно-предметного покажчика (12 508 термінів)...',
    abcAllClasses: 'Усі класи з АПУ',
    abcSearchPlaceholder: 'Фільтр термінів АПУ (укр./рос., напр. «манометр», «клапан», «перемикач»)...',
    abcAllLetters: 'Усі',
    abcShowing: (s, t) => `Показано ${s} із ${t} термінів. Клік по коду відкриває повну верифіковану розшифровку.`,
    abcIndexOfClass: (c) => `Покажчик кл. ${c}`,
    abcNotInChm: 'немає в CHM',
    abcShowMore100: 'Показати ще 100 термінів',

    glossaryTitle: 'Терміни та тлумачення (класи деталей 71–76)',
    glossarySubtitle: (n) => `Офіційний ілюстрований глосарій геометричних елементів із CHM (${n} термінів, 96 ескізів)`,
    glossaryLoading: 'Завантаження словника термінів та ескізів...',
    glossarySearchPlaceholder: 'Пошук за терміном або визначенням (напр. «паз», «отвір», «сектор»)...',

    pzDocTitle: 'Ілюстрований визначник деталей (ПЗ 1.79.100)',
    pzDocSubtitle: 'Класи 71, 72, 73, 74, 75, 76 — пояснювальна записка та 132 ілюстрації з CHM (оригінал)',
    vvDocTitle: 'Класифікатор ЄСКД — Вступ (1.79.100)',
    vvDocSubtitle: 'Загальна частина, склад класифікатора та правила присвоєння позначень (оригінал)',
    docLoading: (t) => `Завантаження документа «${t}»...`,
    tocTitle: (n) => `Зміст (${n})`,

    auditTitle: 'Верифікація та аудит точності бази ЄСКД',
    auditSubtitle: 'Детермінований екстракт 1:1 без генерації ШІ • Перевірено двома незалежними парсерами',
    auditClasses: 'Класів ЄСКД',
    auditUniqueCodes: 'Унікальних кодів',
    auditDuplicates: 'Дублів / колізій кодів',
    auditOrphans: 'Розірваних вузлів',
    auditAbcTerms: 'Термінів у АПУ',
    auditSketches: 'Перевірених ескізів',
    auditChecksumTitle: 'Контрольна сума джерела та подвійна перевірка',
    auditSourceFile: 'Файл-джерело:',
    auditDualCheck: (r) =>
      `Перевірка: Python-парсер == Node.js JS VM по всіх ${r} вихідних рядках; сліпа перевірка 200 випадкових кодів + 100% перевірка файлів ескізів на диску — 0 помилок.`,
    auditFixesTitle: (c, t) => `Журнал виправлених друкарських дефектів вихідного CHM (${c} із ${t} рядків)`,
    auditFixesDesc:
      'Під час автоматичного аудиту в самому вихідному CHM було виявлено 7 колізій/повторів та 4 структурні пропуски. Усі вони прозоро задокументовані нижче, щоб жоден код не вказував на 2 різні вироби:',
    auditBefore: 'Було в CHM:',
    auditAfter: 'Результат:',
    auditRowLabel: (l) => `рядок ${l}`,
  },

  ru: {
    brandTitle: 'Классификатор',
    brandTooltip: 'На главную страницу поиска ЕСКД',
    navSearch: 'Поиск',
    navCatalog: 'Каталог классов',
    navAbc: 'АПУ указатель',
    navDocs: 'Справочники',
    docGlossaryTitle: 'Термины и эскизы',
    docGlossarySub: '105 определений и 96 схем (кл. 71–76)',
    docPzTitle: 'Иллюстрированный справочник ПЗ',
    docPzSub: 'ПЗ 1.79.100 — 132 иллюстрации',
    docVvTitle: 'Введение в ЕСКД',
    docVvSub: 'Правила классификации 1.79.100',
    verifyPill: (c) => `${c} кодов • 0 дублей`,
    verifyPillTooltip: 'Отчет двойной проверки базы данных (0 дублей, 1:1 с CHM)',
    themeAuto: 'Системная тема',
    themeLight: 'Светлая тема',
    themeDark: 'Темная тема',
    themeTooltip: (m) =>
      m === 'system'
        ? 'Тема: Авто (как в системе) — нажмите для светлой'
        : m === 'light'
          ? 'Тема: Светлая — нажмите для темной'
          : 'Тема: Темная — нажмите для авто (системной)',
    langSwitchTitle: 'Переключить язык интерфейса и классификатора (UA / RU)',

    heroTitle: 'Быстрый поиск кода ЕСКД',
    heroSubtitle:
      'Введите название прибора, детали или обозначение на русском или украинском. Каждый из 79 922 кодов проверен 1:1 по исходному CHM с полной 5-уровневой расшифровкой.',
    searchPlaceholder: 'Например: вольтметр, блок питания, печатная плата, вал с резьбой или 411161...',
    searchLoadingPlaceholder: 'Загрузка индекса 79 922 кодов...',
    searchIndexLoading: 'Подготовка быстрого поискового индекса по всем 44 классам (79 922 кодов)...',
    tryLabel: 'Попробуйте:',
    examples: [
      'вольтметр',
      'осциллограф',
      'блок питания',
      'печатная плата',
      'датчик температуры',
      'датчик давления',
      'клапан предохранительный',
      'подшипник шариковый',
      'вал ступенчатый',
      '411161',
    ],
    levelAll: 'Все уровни',
    levelLeaves: '6-значные виды',
    levelGroups: 'Группы / подгруппы',
    synChip: 'Синонимы UA↔RU',
    synChipTitle: 'Умный поиск по инженерным синонимам и терминам ЕСКД',
    exactPhraseChip: 'Точная фраза',
    exactPhraseTitle: 'Точный дословный поиск без синонимов',
    withSketchChip: 'С эскизами',
    withSketchTitle: 'Только детали (кл. 71–76) с официальными эскизами',
    fuzzyPrefix: 'Точных совпадений по',
    fuzzyMid: 'не найдено. Показаны результаты для:',
    synBannerPrefix: 'Поиск ЕСКД:',
    synDisableBtn: 'Только точное слово',
    quickAccess: 'Быстрый доступ',
    bookmarksLabel: 'Избранные',
    recentLabel: 'Недавние',
    codeFoundPrefix: 'Код',
    foundLabel: 'Найдено',
    foundCount: (n) => `${n} позиций`,
    inClassSuffix: (cls, name) => ` в классе ${cls} (${name})`,
    msLabel: 'мс',
    navArrowsHint: 'навигация ↑↓',
    showAllClasses: (n) => `Показать все классы (${n})`,
    allDomains: 'Все отрасли',
    nothingFoundTitle: (q) => `По запросу «${q}» ничего не найдено`,
    nothingFoundHint:
      'Попробуйте более короткий корень слова (напр. «измер», «давлен», «реле», «манометр»), уберите лишние слова или сбросьте фильтры.',
    searchAll44Btn: 'Искать по всем 44 классам',
    disableExactBtn: 'Выключить «Точную фразу»',
    enableSynBtn: 'Включить синонимы UA↔RU',
    showMoreBtn: (step, rest) => `Показать еще (${step} из ${rest} оставшихся)`,
    copyBtn: 'Копировать',
    copiedShort: 'OK',
    openTreeTooltip: 'Открыть в каталоге класса',
    exactCodeBadge: 'Точный код',
    apuBadge: 'АПУ',
    apuPrefix: 'АПУ:',
    sketchZoomTitle: 'Нажмите, чтобы увеличить эскиз',

    levelNames: { 2: 'Класс', 3: 'Подкласс', 4: 'Группа', 5: 'Подгруппа', 6: 'Вид' },
    groupTitles: {
      instruments: 'Приборы, измерения, электроника и связь',
      details: 'Детали (классы 71–76 с эскизами)',
      electrical: 'Электротехника и энергетика',
      mechanical: 'Общемашиностроительные узлы, оснастка, арматура',
      transport: 'Транспорт и подъемно-транспортное оборудование',
      industrial: 'Промышленное и технологическое оборудование',
      general: 'Тара, мебель, изделия бытового назначения',
    },

    all44Btn: 'Все 44',
    allClassesBtn: 'Все классы',
    classLabel: (cls) => `Класс ${cls}`,
    positionsCount: (n) => `${n} позиций`,
    sketchesCount: (n) => `${n} эскизов`,
    filterInsideClass: (cls) => `Искать внутри класса ${cls}...`,
    loadingCatalog: 'Загрузка каталога классов...',
    loadingClass: (cls) => `Загрузка класса ${cls}...`,
    stepLabels: [
      { len: 2, num: 'Шаг 1', label: 'Класс', placeholder: 'Выберите класс' },
      { len: 3, num: 'Шаг 2', label: 'Подкласс', placeholder: 'Выберите подкласс' },
      { len: 4, num: 'Шаг 3', label: 'Группа', placeholder: 'Выберите группу' },
      { len: 5, num: 'Шаг 4', label: 'Подгруппа', placeholder: 'Выберите подгруппу' },
      { len: 6, num: 'Шаг 5', label: 'Вид', placeholder: 'Выберите 6-й знак' },
    ],
    chooseBelowSuffix: 'ниже ↓',
    foundInClass: (cls, n) => `Найдено в классе ${cls}: ${n}`,
    allTypesInSubgroup: (code, n) => `Все виды в подгруппе ${code} (${n})`,
    chooseLevel: (lvl, n) => `Выберите ${lvl} (${n})`,
    viewBoth: 'Список + Эскизы',
    viewGrid: (n) => `Эскизы (${n})`,
    viewList: 'Список',
    noFilteredItems: 'Нет позиций по текущему фильтру.',
    typicalSketchesTitle: (n) => `Эскизы типовых деталей (${n})`,
    sketchGalleryHint: 'Клик — выбрать код, двойной клик — увеличить',

    inspectorEmptyTitle: 'Карточка верификации кода',
    inspectorEmptyHint:
      'Нажмите на любой код слева (или используйте стрелки ↑↓), чтобы проверить полную 5-уровневую расшифровку, эскиз и точный источник в CHM.',
    inspectorBookmarks: (n) => `Избранные коды (${n})`,
    inspectorRecent: 'Недавно просмотренные',
    accuracyGuaranteeTitle: 'Проверка точности 1:1',
    accuracyGuaranteeText:
      'В базе 79 922 уникальных кодов и 0 дублей — ни один код не может относиться к двум разным приборам.',
    addBookmark: 'Добавить в избранное',
    removeBookmark: 'Убрать из избранного',
    closeCard: 'Закрыть карточку',
    officialSketch: (code) => `Официальный эскиз (${code}.png)`,
    clickToZoomSketch: 'Нажмите, чтобы увеличить эскиз',
    fullChainTitle: 'Полная 5-уровневая расшифровка (CHM 1:1)',
    chmOriginalLabel: 'Оригинал из CHM (1:1)',
    chmOriginalBadge: 'Сверка с оригиналом',
    apuTermsTitle: 'Термины Алфавитного указателя (АПУ)',
    auditNoteTitle: 'Примечание аудита CHM',
    desigTitle: 'Конструктор обозначения (ГОСТ 2.201)',
    orgCodePlaceholder: 'Код орг. (АБВГ)',
    serialPlaceholder: 'Номер (001)',
    openInCatalogBtn: (cls) => `Открыть в каталоге класса ${cls}`,
    sourceVerifiedTitle: 'Источник проверен 1:1',
    sourceLine: (line) => `строка ${line}`,
    sourceRestoredHeader: 'восстановленный заголовок',
    copiedToast: (label) => `Скопировано: ${label}`,
    codeLabelPrefix: 'Код',
    desigLabelPrefix: 'Обозначение',

    abcTitle: 'Алфавитно-предметный указатель (АПУ)',
    abcSubtitle: (n) => `Официальные названия приборов, изделий и деталей из 38 указателей CHM (${n} терминов)`,
    abcLoading: 'Загрузка Алфавитно-предметного указателя (12 508 терминов)...',
    abcAllClasses: 'Все классы с АПУ',
    abcSearchPlaceholder: 'Фильтр терминов АПУ (рус./укр., напр. «манометр», «клапан», «переключатель»)...',
    abcAllLetters: 'Все',
    abcShowing: (s, t) => `Показано ${s} из ${t} терминов. Клик по коду открывает полную верифицированную расшифровку.`,
    abcIndexOfClass: (c) => `Указатель кл. ${c}`,
    abcNotInChm: 'нет в CHM',
    abcShowMore100: 'Показать еще 100 терминов',

    glossaryTitle: 'Термины и толкования (классы деталей 71–76)',
    glossarySubtitle: (n) => `Официальный иллюстрированный глоссарий геометрических элементов из CHM (${n} терминов, 96 эскизов)`,
    glossaryLoading: 'Загрузка словаря терминов и эскизов...',
    glossarySearchPlaceholder: 'Поиск по термину или определению (напр. «паз», «отверстие», «сектор»)...',

    pzDocTitle: 'Иллюстрированный определитель деталей (ПЗ 1.79.100)',
    pzDocSubtitle: 'Классы 71, 72, 73, 74, 75, 76 — пояснительная записка и 132 иллюстрации из CHM',
    vvDocTitle: 'Классификатор ЕСКД — Введение (1.79.100)',
    vvDocSubtitle: 'Общая часть, состав классификатора и правила присвоения обозначений',
    docLoading: (t) => `Загрузка документа «${t}»...`,
    tocTitle: (n) => `Содержание (${n})`,

    auditTitle: 'Верификация и аудит точности базы ЕСКД',
    auditSubtitle: 'Детерминированный экспорт 1:1 без генерации ИИ • Проверено двумя независимыми парсерами',
    auditClasses: 'Классов ЕСКД',
    auditUniqueCodes: 'Уникальных кодов',
    auditDuplicates: 'Дублей / коллизий кодов',
    auditOrphans: 'Разорванных узлов',
    auditAbcTerms: 'Терминов в АПУ',
    auditSketches: 'Проверенных эскизов',
    auditChecksumTitle: 'Контрольная сумма источника и двойная проверка',
    auditSourceFile: 'Файл-источник:',
    auditDualCheck: (r) =>
      `Проверка: Python-парсер == Node.js JS VM по всем ${r} исходным строкам; слепая проверка 200 случайных кодов + 100% проверка файлов эскизов на диске — 0 ошибок.`,
    auditFixesTitle: (c, t) => `Журнал исправленных опечаток исходного CHM (${c} из ${t} строк)`,
    auditFixesDesc:
      'В ходе автоматического аудита в самом исходном CHM было обнаружено 7 коллизий/повторов и 4 структурных пропуска. Все они прозрачно задокументированы ниже, чтобы ни один код не указывал на 2 разных изделия:',
    auditBefore: 'Было в CHM:',
    auditAfter: 'Результат:',
    auditRowLabel: (l) => `строка ${l}`,
  },
};
