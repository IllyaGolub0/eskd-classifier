import {
  AncestorStep,
  IndexedNode,
  RawSearchRow,
  SearchResponse,
  SearchResultItem,
} from '../types';
import { extractEskdCodeFromInput, formatPaddedCode, LEVEL_LABELS } from './codeFormat';
import { buildQueryTokens, collapseDoubleLetters, normalizeText } from './synonyms';

export interface SearchOptions {
  classFilter?: string;
  levelFilter?: 'all' | 'leaves' | 'groups';
  hasImageOnly?: boolean;
  useSynonyms?: boolean;
  exactPhrase?: boolean;
  limit?: number;
}

const WORD_SEP_CHARS = new Set([
  ' ', '-', '(', ')', ',', '.', ';', ':', '/', '"', '«', '»', '[', ']', '\t',
]);

/**
 * Matches `needle` inside `haystack`:
 *   0 = no match
 *   1 = mid-word substring match (disabled for short needles <= 3 chars)
 *   2 = word-start prefix match (e.g. "винт" in "винторезные")
 *   3 = tight whole-word / inflectional match (word length <= needle.length + 3, e.g. "винт" in "винты", NOT "винторезные"!)
 */
function matchTerm(haystack: string, needle: string): 0 | 1 | 2 | 3 {
  if (!haystack || !needle) return 0;
  let pos = haystack.indexOf(needle);
  if (pos === -1) return 0;

  let best: 0 | 1 | 2 | 3 = needle.length <= 3 ? 0 : 1;
  const maxTightEnd = needle.length + (needle.includes(' ') ? 5 : 3);

  while (pos !== -1) {
    const startOk = pos === 0 || WORD_SEP_CHARS.has(haystack[pos - 1]);
    if (startOk) {
      if (best < 2) best = 2;
      // Measure full word length from pos until next separator
      let end = pos + needle.length;
      while (end < haystack.length && !WORD_SEP_CHARS.has(haystack[end])) {
        end++;
      }
      if (end - pos <= maxTightEnd) {
        return 3;
      }
    }
    pos = haystack.indexOf(needle, pos + 1);
  }
  return best;
}

/** Fast bounded Levenshtein distance (returns > maxDist immediately when exceeded) */
function boundedEditDistance(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

export interface ExtendedSearchResponse extends SearchResponse {
  fuzzyCorrectedQuery?: string | null;
  didYouMean?: string[];
}

export class EskdSearchEngine {
  private nodes: IndexedNode[] = [];
  private byCode: Map<string, IndexedNode> = new Map();
  /** Pre-indexed unique vocabulary of ESKD words (for sub-8ms fuzzy typo correction!) */
  private vocabByLen: Map<number, Array<{ word: string; freq: number }>> = new Map();
  private ready = false;

  public isReady(): boolean {
    return this.ready;
  }

  public loadFromRaw(rows: RawSearchRow[]): void {
    const nodes: IndexedNode[] = new Array(rows.length);
    const byCode = new Map<string, IndexedNode>();
    const wordFreq = new Map<string, number>();

    for (let i = 0; i < rows.length; i++) {
      const [code, desc, abc, hasImgNum, childCount] = rows[i];
      const descNorm = collapseDoubleLetters(normalizeText(desc));
      const abcNorm = abc ? collapseDoubleLetters(normalizeText(abc)) : '';
      const node: IndexedNode = {
        code,
        cls: code.slice(0, 2),
        level: code.length,
        desc,
        descNorm,
        abc,
        abcNorm,
        hasImg: hasImgNum === 1,
        childCount,
      };
      nodes[i] = node;
      byCode.set(code, node);

      // Index words >= 5 chars into fuzzy vocabulary (both desc and ABC)
      const combined = abc ? `${desc} ${abc}` : desc;
      const words = normalizeText(combined).match(/[а-яa-z]{5,}/g);
      if (words) {
        for (let k = 0; k < words.length; k++) {
          const w = words[k];
          wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
        }
      }
    }

    const vocabByLen = new Map<number, Array<{ word: string; freq: number }>>();
    for (const [word, freq] of wordFreq.entries()) {
      if (freq < 2) continue; // skip rare OCR typos in vocab
      const arr = vocabByLen.get(word.length);
      if (arr) arr.push({ word, freq });
      else vocabByLen.set(word.length, [{ word, freq }]);
    }

    this.nodes = nodes;
    this.byCode = byCode;
    this.vocabByLen = vocabByLen;
    this.ready = true;
  }

  public getNode(code: string): IndexedNode | undefined {
    return this.byCode.get(code);
  }

  public getAncestors(code: string, includeSelf = false): AncestorStep[] {
    const steps: AncestorStep[] = [];
    const maxLen = includeSelf ? code.length : code.length - 1;
    for (let len = 2; len <= maxLen; len++) {
      const prefix = code.slice(0, len);
      const n = this.byCode.get(prefix);
      if (n) {
        steps.push({
          code: n.code,
          rawCode: formatPaddedCode(n.code),
          level: n.level,
          levelLabel: LEVEL_LABELS[n.level] || '',
          desc: n.desc,
        });
      }
    }
    return steps;
  }

  /** Fast fuzzy typo correction for a single word >= 5 chars (with double-letter normalization) */
  private suggestTypoCorrection(rawWord: string): string | null {
    const wRaw = normalizeText(rawWord).replace(/і/g, 'и').replace(/ї/g, 'и').replace(/є/g, 'е');
    const w = collapseDoubleLetters(wRaw);
    if (w.length < 5) return null;
    const maxDist = w.length >= 7 ? 2 : 1;
    let bestWord: string | null = null;
    let bestDist = maxDist + 1;
    let bestFreq = 0;

    for (let len = Math.max(5, w.length - maxDist); len <= w.length + maxDist + 2; len++) {
      const bucket = this.vocabByLen.get(len);
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const cand = bucket[i];
        const candCollapsed = collapseDoubleLetters(cand.word);
        if (candCollapsed[0] !== w[0] && candCollapsed[1] !== w[1]) continue;
        const d = boundedEditDistance(w, candCollapsed, maxDist);
        if (d <= maxDist && (d < bestDist || (d === bestDist && cand.freq > bestFreq))) {
          bestDist = d;
          bestFreq = cand.freq;
          bestWord = cand.word;
        }
      }
    }
    return bestWord;
  }

  public search(rawQuery: string, options: SearchOptions = {}): ExtendedSearchResponse {
    const res = this.runSearchCore(rawQuery, options);
    // Automatic transparent fuzzy typo fallback ONLY when 0 matches & not exactPhrase & not code query
    if (
      res.totalMatches === 0 &&
      !res.isCodeQuery &&
      !options.exactPhrase &&
      rawQuery.trim().length >= 5
    ) {
      const words = normalizeText(rawQuery)
        .replace(/[^\p{L}\p{N}-]+/gu, ' ')
        .trim()
        .split(/\s+/);
      let anyChanged = false;
      const correctedWords = words.map((w) => {
        const sug = this.suggestTypoCorrection(w);
        if (sug && sug !== w) {
          anyChanged = true;
          return sug;
        }
        return w;
      });
      if (anyChanged) {
        const correctedQuery = correctedWords.join(' ');
        const retry = this.runSearchCore(correctedQuery, options);
        if (retry.totalMatches > 0) {
          return {
            ...retry,
            query: rawQuery.trim(),
            fuzzyCorrectedQuery: correctedQuery,
          };
        }
      }
    }
    return res;
  }

  private runSearchCore(rawQuery: string, options: SearchOptions = {}): ExtendedSearchResponse {
    const t0 = performance.now();
    const {
      classFilter = 'all',
      levelFilter = 'all',
      hasImageOnly = false,
      useSynonyms = true,
      exactPhrase = false,
      limit = 200,
    } = options;

    const trimmed = rawQuery.trim();
    if (!trimmed || !this.ready) {
      return {
        query: trimmed,
        isCodeQuery: false,
        extractedCode: null,
        totalMatches: 0,
        results: [],
        classCounts: {},
        expansions: [],
        elapsedMs: 0,
      };
    }

    // 1. Direct ESKD Code lookup (e.g. "411114", "41.11.14", "АБВГ.411114.001", "7111")
    const extractedCode = extractEskdCodeFromInput(trimmed);
    if (extractedCode) {
      const classCounts: Record<string, number> = {};
      const matched: SearchResultItem[] = [];

      const exact = this.byCode.get(extractedCode);
      if (exact) {
        classCounts[exact.cls] = (classCounts[exact.cls] || 0) + 1;
        if (this.passesFilters(exact, classFilter, levelFilter, hasImageOnly)) {
          matched.push(this.toResult(exact, 2000, 'exact_code', [extractedCode]));
        }
      }

      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        if (n.code === extractedCode) continue;
        if (n.code.startsWith(extractedCode)) {
          classCounts[n.cls] = (classCounts[n.cls] || 0) + 1;
          if (this.passesFilters(n, classFilter, levelFilter, hasImageOnly)) {
            const score = 1500 - (n.level - extractedCode.length) * 100;
            matched.push(this.toResult(n, score, 'code_prefix', [extractedCode]));
          }
        }
      }

      if (!exact && matched.length === 0) {
        let cur = extractedCode;
        while (cur.length >= 2) {
          cur = cur.slice(0, -1);
          const anc = this.byCode.get(cur);
          if (anc) {
            classCounts[anc.cls] = (classCounts[anc.cls] || 0) + 1;
            matched.push(this.toResult(anc, 1200, 'code_prefix', [cur]));
            break;
          }
        }
      }

      matched.sort((a, b) => b.score - a.score || a.node.code.localeCompare(b.node.code));
      return {
        query: trimmed,
        isCodeQuery: true,
        extractedCode,
        totalMatches: matched.length,
        results: matched.slice(0, limit),
        classCounts,
        expansions: [],
        elapsedMs: Math.round((performance.now() - t0) * 10) / 10,
      };
    }

    // 2. Multi-keyword / Phrase Search with distance-weighted hierarchy & exact-word scoring
    const phraseNorm = collapseDoubleLetters(normalizeText(trimmed));
    const { tokens, expansions, preferredClasses } = buildQueryTokens(
      trimmed,
      exactPhrase ? false : useSynonyms,
    );
    if (tokens.length === 0) {
      return {
        query: trimmed,
        isCodeQuery: false,
        extractedCode: null,
        totalMatches: 0,
        results: [],
        classCounts: {},
        expansions: [],
        elapsedMs: 0,
      };
    }

    const compiledTokens = tokens.map((tk) => ({
      raw: tk.raw,
      primary: tk.primaryVariants.map((v) => collapseDoubleLetters(v)),
      synonymClauses: tk.synonymClauses.map((clause) =>
        clause.map((term) => collapseDoubleLetters(term)),
      ),
    }));

    // Separate caches for:
    //  - specificParentText (levels 3..L-1, i.e. Subclass/Group/Subgroup — NEVER contaminated by mega-summary class root!)
    //  - classRootText (level 2 only — heavily down-weighted fallback for classes like 71..76!)
    const specificParentCache = new Map<string, string>();
    const getSpecificParentText = (code: string): string => {
      if (code.length <= 3) return '';
      const parentCode = code.slice(0, -1);
      const cached = specificParentCache.get(parentCode);
      if (cached !== undefined) return cached;
      let acc = '';
      for (let len = 3; len < code.length; len++) {
        const anc = this.byCode.get(code.slice(0, len));
        if (anc) acc += ' ' + anc.descNorm;
      }
      specificParentCache.set(parentCode, acc);
      return acc;
    };

    const classRootCache = new Map<string, string>();
    const getClassRootText = (cls: string): string => {
      let t = classRootCache.get(cls);
      if (t === undefined) {
        const root = this.byCode.get(cls);
        t = root ? root.descNorm : '';
        classRootCache.set(cls, t);
      }
      return t;
    };

    const isDocIntent =
      /документ|норм|правил|метод|контрол|упаков|маркиров|хранен|транспорт|эксплуат|ремонт|материал/.test(
        phraseNorm,
      );

    const classCounts: Record<string, number> = {};
    const scored: Array<{
      node: IndexedNode;
      score: number;
      matchKind: SearchResultItem['matchKind'];
      matchedTerms: string[];
    }> = [];

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const selfText = n.descNorm;
      const abcText = n.abcNorm;

      // Exact phrase mode
      if (exactPhrase) {
        const selfM = matchTerm(selfText, phraseNorm);
        const abcM = abcText ? matchTerm(abcText, phraseNorm) : 0;
        let specM: 0 | 1 | 2 | 3 = 0;
        if (!selfM && !abcM) {
          specM = matchTerm(getSpecificParentText(n.code) + ' ' + selfText, phraseNorm);
        }
        if (!selfM && !abcM && !specM) continue;

        classCounts[n.cls] = (classCounts[n.cls] || 0) + 1;
        if (!this.passesFilters(n, classFilter, levelFilter, hasImageOnly)) continue;

        let score = abcM ? 540 : selfM ? 420 : 160;
        if (selfM === 3 || abcM === 3) score += 160;
        else if (selfM === 2 || abcM === 2) score += 80;
        if (selfText === phraseNorm || selfText.startsWith(phraseNorm)) score += 120;
        if (n.level === 6) score += 18;
        if (!isDocIntent && n.code.length >= 3 && n.code[2] === '0') score -= 95;
        scored.push({
          node: n,
          score,
          matchKind: abcM ? 'abc_match' : selfM ? 'direct_text' : 'hierarchy_text',
          matchedTerms: [trimmed],
        });
        continue;
      }

      let allMatched = true;
      let selfHits = 0;
      let abcHits = 0;
      let specParentHits = 0;
      let rootOnlyHits = 0;
      let primaryHits = 0;
      let synHits = 0;
      let synHeadInSelf = 0;
      let tightWordHits = 0;
      let boundaryHits = 0;
      let exactHeadwordBonus = 0;

      let specLoaded = false;
      let specText = '';
      const ensureSpecParent = () => {
        if (!specLoaded) {
          specText = getSpecificParentText(n.code);
          specLoaded = true;
        }
        return specText;
      };

      const matchedTerms: string[] = [];

      for (let t = 0; t < compiledTokens.length; t++) {
        const ct = compiledTokens[t];
        let matched = false;
        let inSelf = false;
        let inAbc = false;
        let inSpecParent = false;
        let inRootOnly = false;
        let viaPrimary = false;
        let bestMatchQuality = 0;

        // 2a. Primary variants in self AND ABC
        for (let v = 0; v < ct.primary.length; v++) {
          const variant = ct.primary[v];
          const sm = matchTerm(selfText, variant);
          const am = abcText ? matchTerm(abcText, variant) : 0;
          if (sm || am) {
            matched = true;
            if (sm) {
              inSelf = true;
              if (selfText.startsWith(variant) && selfText.length <= variant.length + 4) {
                exactHeadwordBonus += 170;
              } else if (selfText.startsWith(variant)) {
                exactHeadwordBonus += 60;
              }
            }
            if (am) inAbc = true;
            viaPrimary = true;
            bestMatchQuality = Math.max(bestMatchQuality, sm, am);
            matchedTerms.push(variant);
            break;
          }
        }

        // 2b. Primary variants in specific ancestors (levels 3..L-1)
        if (!matched) {
          const sp = ensureSpecParent();
          if (sp) {
            for (let v = 0; v < ct.primary.length; v++) {
              const variant = ct.primary[v];
              const pm = matchTerm(sp, variant);
              if (pm) {
                matched = true;
                inSpecParent = true;
                viaPrimary = true;
                bestMatchQuality = Math.max(bestMatchQuality, pm);
                matchedTerms.push(variant);
                break;
              }
            }
          }
        }

        // 2c. Synonym AND-clauses across (self + abc + specific ancestors)
        if (!matched && ct.synonymClauses.length > 0) {
          const sp = ensureSpecParent();
          for (let c = 0; c < ct.synonymClauses.length; c++) {
            const clause = ct.synonymClauses[c];
            let clauseOk = true;
            let clauseInSelf = false;
            let clauseInAbc = false;
            let clauseInSpec = false;
            let clauseHeadInSelf = false;
            let clauseQuality = 3;

            for (let k = 0; k < clause.length; k++) {
              const part = clause[k];
              const sm = matchTerm(selfText, part);
              const am = abcText ? matchTerm(abcText, part) : 0;
              const pm = !sm && !am && sp ? matchTerm(sp, part) : 0;
              if (!sm && !am && !pm) {
                clauseOk = false;
                break;
              }
              if (sm) {
                clauseInSelf = true;
                if (k === 0) clauseHeadInSelf = true;
              }
              if (am) clauseInAbc = true;
              if (pm) clauseInSpec = true;
              clauseQuality = Math.min(clauseQuality, Math.max(sm, am, pm));
            }
            if (clauseOk) {
              matched = true;
              inSelf = clauseInSelf;
              inAbc = clauseInAbc;
              inSpecParent = clauseInSpec;
              if (clauseHeadInSelf) synHeadInSelf++;
              bestMatchQuality = clauseQuality;
              for (const part of clause) matchedTerms.push(part);
              break;
            }
          }
        }

        // 2d. Last-resort fallback: check class root (level 2) ONLY for detail classes 71..76
        // or single-class coherent roots (e.g. 31 Подшипники, 38 Двигатели, 49 Арматура, 52 Машины электр., 94 Медтехника)
        // NEVER let mega-summary roots (40, 41, 43, 67, 75) leak unrelated subclasses into a query!
        if (!matched && n.level >= 3 && (n.cls === '31' || n.cls === '38' || n.cls === '49' || n.cls === '52' || n.cls === '71' || n.cls === '72' || n.cls === '73' || n.cls === '74' || n.cls === '76' || n.cls === '94')) {
          const rootText = getClassRootText(n.cls);
          for (let v = 0; v < ct.primary.length; v++) {
            const rm = matchTerm(rootText, ct.primary[v]);
            if (rm) {
              matched = true;
              inRootOnly = true;
              viaPrimary = true;
              bestMatchQuality = rm;
              matchedTerms.push(ct.primary[v]);
              break;
            }
          }
          if (!matched && ct.synonymClauses.length > 0) {
            const sp = ensureSpecParent();
            const fullFallback = rootText + ' ' + sp + ' ' + selfText + ' ' + abcText;
            for (let c = 0; c < ct.synonymClauses.length; c++) {
              const clause = ct.synonymClauses[c];
              if (clause.every((part) => matchTerm(fullFallback, part) > 0)) {
                matched = true;
                inRootOnly = true;
                bestMatchQuality = 2;
                for (const part of clause) matchedTerms.push(part);
                break;
              }
            }
          }
        }

        if (!matched) {
          allMatched = false;
          break;
        }

        if (inSelf) selfHits++;
        if (inAbc) abcHits++;
        if (inSpecParent && !inSelf && !inAbc) specParentHits++;
        if (inRootOnly) rootOnlyHits++;
        if (viaPrimary) primaryHits++;
        else synHits++;
        if (bestMatchQuality === 3) tightWordHits++;
        else if (bestMatchQuality === 2) boundaryHits++;
      }

      if (!allMatched) continue;

      classCounts[n.cls] = (classCounts[n.cls] || 0) + 1;
      if (!this.passesFilters(n, classFilter, levelFilter, hasImageOnly)) continue;

      let score = 0;
      let matchKind: SearchResultItem['matchKind'] = 'hierarchy_text';
      const totalTokens = compiledTokens.length;

      if (abcHits > 0 && selfHits + abcHits >= totalTokens) {
        score += 560;
        matchKind = 'abc_match';
        if (
          abcText === phraseNorm ||
          abcText.startsWith(phraseNorm + ' ;') ||
          abcText.includes('; ' + phraseNorm + ' ;') ||
          abcText.endsWith('; ' + phraseNorm)
        ) {
          score += 240;
        }
      } else if (selfHits === totalTokens) {
        score += 480;
        matchKind = 'direct_text';
      } else if (selfHits > 0 || abcHits > 0) {
        score += 300 + (selfHits + abcHits) * 55;
        matchKind = abcHits > 0 ? 'abc_match' : 'direct_text';
      } else if (specParentHits > 0) {
        score += 110;
        matchKind = 'hierarchy_text';
      } else {
        score += 40;
        matchKind = 'hierarchy_text';
      }

      // Huge boost for tight whole-word match ("Винты" >> "токарно-винторезные", "Кабели" >> "Кабельшланги")
      score += tightWordHits * 150 + boundaryHits * 50;
      score += exactHeadwordBonus;
      score += synHeadInSelf * 180;
      score += primaryHits * 45 + synHits * 20;

      // Exact phrase match bonus in self
      const pmSelf = matchTerm(selfText, phraseNorm);
      if (pmSelf === 3) score += 200;
      else if (pmSelf === 2) score += 130;
      else if (pmSelf === 1) score += 60;

      // Preferred canonical ESKD domain class boost (keeps primary domain at top without hiding others!)
      if (preferredClasses.has(n.cls)) {
        score += 135;
      }

      // Strongly penalize root-only fallback & normative document subclasses (*0...)
      if (rootOnlyHits > 0) score -= rootOnlyHits * 75;
      if (!isDocIntent && n.code.length >= 3 && n.code[2] === '0') {
        score -= 130;
      }

      // Prefer well-defined groups/subgroups & leaves cleanly
      if (matchKind === 'hierarchy_text') {
        score += n.level === 6 ? 12 : 4;
      } else {
        if (n.level === 5 || n.level === 4) score += 32;
        else if (n.level === 6) score += 28;
        else if (n.level === 3) score += 26;
      }

      score -= Math.min(26, Math.floor(n.desc.length / 35));
      scored.push({ node: n, score, matchKind, matchedTerms });
    }

    scored.sort((a, b) => b.score - a.score || a.node.code.localeCompare(b.node.code));
    const top = scored.slice(0, limit).map((s) => this.toResult(s.node, s.score, s.matchKind, s.matchedTerms));

    return {
      query: trimmed,
      isCodeQuery: false,
      extractedCode: null,
      totalMatches: scored.length,
      results: top,
      classCounts,
      expansions,
      elapsedMs: Math.round((performance.now() - t0) * 10) / 10,
    };
  }

  private passesFilters(
    n: IndexedNode,
    classFilter: string,
    levelFilter: 'all' | 'leaves' | 'groups',
    hasImageOnly: boolean,
  ): boolean {
    if (classFilter !== 'all' && n.cls !== classFilter) return false;
    if (levelFilter === 'leaves' && n.level !== 6) return false;
    if (levelFilter === 'groups' && n.level === 6) return false;
    if (hasImageOnly && !n.hasImg) return false;
    return true;
  }

  private toResult(
    node: IndexedNode,
    score: number,
    matchKind: SearchResultItem['matchKind'],
    matchedTerms: string[],
  ): SearchResultItem {
    return {
      node,
      score,
      matchKind,
      ancestors: this.getAncestors(node.code, false),
      matchedTerms,
      abcList: node.abc ? node.abc.split(' ; ') : [],
    };
  }
}
