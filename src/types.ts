export interface ClassGroup {
  id: string;
  title: string;
  classes: string[];
}

export interface ClassMeta {
  code: string;
  title: string;
  file: string;
  total: number;
  leaves: number;
  images: number;
  hasAbc: boolean;
}

export interface AuditFix {
  class: string;
  file: string;
  line: number;
  code: string;
  affectedRawCode?: string;
  type: string;
  before: string;
  after: string;
}

export interface MetaData {
  sourceFile: string;
  sourceSha256: string;
  dualParserVerified: boolean;
  stats: {
    classes: number;
    rawRows: number;
    uniqueCodes: number;
    duplicatesAfterClean: number;
    orphansAfterClean: number;
    byLevel: Record<string, number>;
    abcTerms: number;
    abcResolution: Record<string, number>;
    detailImages: number;
    glossaryTerms: number;
  };
  groups: ClassGroup[];
  classes: ClassMeta[];
  auditFixes: AuditFix[];
}

export interface ClassItem {
  /** Clean digits without dots, e.g. "411114" */
  c: string;
  /** Raw 6-char padded ESKD code, e.g. "4111.." or "411114" */
  r: string;
  /** Official verbatim description from CHM */
  d: string;
  /** Source line number in scriptXX_den.js (0 if restored missing header) */
  l: number;
  /** Number of immediate child nodes */
  ch: number;
  /** Relative media path for classes 71-76 sketch, e.g. "media/71/711111.png" */
  i?: string;
  /** Official Alphabetical-Subject Index (АПУ) terms pointing to this code */
  t?: string[];
  /** Optional audit note if one of the 11 audited source-CHM cleanups */
  n?: string;
}

export interface ClassData {
  code: string;
  title: string;
  file: string;
  hasAbc: boolean;
  note: string | null;
  stats: {
    total: number;
    leaves: number;
    images: number;
  };
  items: ClassItem[];
}

/** Compact tuple in search_index.json: [code, desc, abcTermsJoined, hasImg(0|1), childCount] */
export type RawSearchRow = [string, string, string, number, number];

export interface IndexedNode {
  code: string;
  cls: string;
  level: number;
  desc: string;
  descNorm: string;
  abc: string;
  abcNorm: string;
  hasImg: boolean;
  childCount: number;
}

export interface AncestorStep {
  code: string;
  rawCode: string;
  level: number;
  levelLabel: string;
  desc: string;
}

export interface SearchResultItem {
  node: IndexedNode;
  score: number;
  matchKind: 'exact_code' | 'code_prefix' | 'abc_match' | 'direct_text' | 'hierarchy_text';
  ancestors: AncestorStep[];
  matchedTerms: string[];
  abcList: string[];
}

export interface SynonymExpansion {
  original: string;
  mapped: string[];
  note?: string;
}

export interface SearchResponse {
  query: string;
  isCodeQuery: boolean;
  extractedCode: string | null;
  totalMatches: number;
  results: SearchResultItem[];
  classCounts: Record<string, number>;
  expansions: SynonymExpansion[];
  elapsedMs: number;
  fuzzyCorrectedQuery?: string | null;
}

export interface AbcRef {
  raw: string;
  target: string | null;
  match: 'exact' | 'group_wildcard' | 'ancestor_fallback' | 'not_in_db';
}

export interface AbcEntry {
  term: string;
  letter: string;
  sourceClass: string;
  classes: string[];
  refs: AbcRef[];
}

export interface GlossaryItem {
  num: number;
  term: string;
  definition: string;
  image: string | null;
}

export interface DocTocItem {
  id: string;
  level: number;
  title: string;
}

export interface DocData {
  html: string;
  toc: DocTocItem[];
}

export type ActiveTab = 'search' | 'browse' | 'abc' | 'glossary' | 'pz' | 'vv';
