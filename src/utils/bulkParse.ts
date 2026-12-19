export interface ParsedBulkItem {
  key: string;
  title: string;
  releaseYear?: number;
}

export interface ParseBulkOptions {
  splitCommas?: boolean;
  extractYear?: boolean;
}

export interface ParseBulkResult {
  items: ParsedBulkItem[];
  intraBatchDuplicates: number;
}

const LIST_PREFIX_RE = /^(?:[-*•–—]\s+|\[\s*[xX ]?\s*\]\s*|\d+[.)]\s+)/;
const TRAILING_YEAR_RE = /\s*\(((?:18|19|20|21)\d{2})\)\s*$/;

export function parseBulkTitles(
  raw: string,
  options: ParseBulkOptions = {}
): ParseBulkResult {
  const { splitCommas = false, extractYear = false } = options;
  if (!raw.trim()) {
    return { items: [], intraBatchDuplicates: 0 };
  }

  const lines = raw.split(/\r?\n/);
  const tokens: string[] = [];

  for (const line of lines) {
    const stripped = line.trim().replace(LIST_PREFIX_RE, '').trim();
    if (!stripped) continue;

    if (splitCommas) {
      const parts = stripped.split(',');
      for (const part of parts) {
        const clean = part.trim().replace(LIST_PREFIX_RE, '').trim();
        if (clean) tokens.push(clean);
      }
    } else {
      tokens.push(stripped);
    }
  }

  const seen = new Set<string>();
  const items: ParsedBulkItem[] = [];
  let intraBatchDuplicates = 0;

  for (const token of tokens) {
    let title = token.replace(/\s+/g, ' ').trim();
    let releaseYear: number | undefined;

    if (extractYear) {
      const match = title.match(TRAILING_YEAR_RE);
      if (match) {
        const candidateTitle = title.slice(0, match.index).trim();
        const yearNum = Number.parseInt(match[1], 10);
        if (candidateTitle && yearNum >= 1880 && yearNum <= 2100) {
          title = candidateTitle;
          releaseYear = yearNum;
        }
      }
    }

    if (!title) continue;
    const dedupeKey = title.toLowerCase();
    if (seen.has(dedupeKey)) {
      intraBatchDuplicates += 1;
      continue;
    }
    seen.add(dedupeKey);
    items.push({
      key: `${dedupeKey}::${releaseYear ?? ''}`,
      title,
      releaseYear,
    });
  }

  return { items, intraBatchDuplicates };
}
