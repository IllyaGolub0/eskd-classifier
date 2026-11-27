import React from 'react';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlights matched keywords in both Ukrainian and Russian text without modifying underlying characters.
 * Handles е/ё/є and и/і/ї equivalences cleanly.
 */
export function HighlightText({
  text,
  terms,
}: {
  text: string;
  terms: string[];
}): React.ReactElement {
  const unique = Array.from(
    new Set(
      terms
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
        .sort((a, b) => b.length - a.length),
    ),
  );
  if (unique.length === 0 || !text) {
    return <>{text}</>;
  }

  const pattern = unique
    .map((term) =>
      escapeRegex(term)
        .replace(/[еёє]/gi, '[еёє]')
        .replace(/[иіїы]/gi, '[иіїы]')
        .replace(/([бвгджзклмнпрстфхцчшщ])/gi, '$1+'),
    )
    .join('|');

  let rx: RegExp;
  try {
    rx = new RegExp(`(${pattern})`, 'gi');
  } catch {
    return <>{text}</>;
  }

  const parts = text.split(rx);
  if (parts.length === 1) return <>{text}</>;

  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark key={idx} className="hl-mark">
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}
