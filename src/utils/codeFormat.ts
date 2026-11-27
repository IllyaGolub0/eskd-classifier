import { Lang, UI_STRINGS } from '../i18n/translations';

export const LEVEL_LABELS: Record<number, string> = {
  2: 'Клас',
  3: 'Підклас',
  4: 'Група',
  5: 'Підгрупа',
  6: 'Вид',
};

export function getLevelLabel(level: number, lang: Lang = 'uk'): string {
  return UI_STRINGS[lang].levelNames[level] || '';
}

export function formatPaddedCode(cleanCode: string): string {
  return cleanCode.padEnd(6, '.');
}

export function splitCodeDigits(
  cleanCode: string,
  lang: Lang = 'uk',
): Array<{ text: string; label: string; filled: boolean }> {
  const padded = cleanCode.padEnd(6, '·');
  const names = UI_STRINGS[lang].levelNames;
  return [
    { text: padded.slice(0, 2), label: names[2], filled: cleanCode.length >= 2 },
    { text: padded.slice(2, 3), label: names[3], filled: cleanCode.length >= 3 },
    { text: padded.slice(3, 4), label: names[4], filled: cleanCode.length >= 4 },
    { text: padded.slice(4, 5), label: names[5], filled: cleanCode.length >= 5 },
    { text: padded.slice(5, 6), label: names[6], filled: cleanCode.length >= 6 },
  ];
}

export function extractEskdCodeFromInput(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  const fullDesig = s.match(/^[A-Za-zА-Яа-яІіЇїЄєҐґ]{4}[.\s-]+(\d{6})(?:[.\s-]+\d{1,3})?$/);
  if (fullDesig) {
    return fullDesig[1];
  }

  if (/^[\d.\s-]+$/.test(s)) {
    const digits = s.replace(/\D/g, '');
    if (digits.length >= 2 && digits.length <= 6) {
      return digits;
    }
  }

  return null;
}

export function getDetailImagePath(cleanCode: string, hasImg: boolean): string | null {
  if (!hasImg || cleanCode.length < 2) return null;
  return `media/${cleanCode.slice(0, 2)}/${cleanCode}.png`;
}

export function formatFullDesignation(code: string, orgPrefix: string, serialNum: string): string {
  const cleanPrefix = orgPrefix.trim().toUpperCase();
  const cleanSerial = serialNum.trim();
  const paddedCode = code.length === 6 ? code : code.padEnd(6, 'X');
  if (!cleanPrefix) {
    return cleanSerial ? `${paddedCode}.${cleanSerial}` : code;
  }
  return cleanSerial ? `${cleanPrefix}.${paddedCode}.${cleanSerial}` : `${cleanPrefix}.${paddedCode}.`;
}
