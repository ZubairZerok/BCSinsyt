import React from 'react';

/**
 * Minimal, safe markdown renderer for lesson content (no HTML injection).
 * Supports: #–#### headings, paragraphs (soft line breaks), -/* bullets with
 * indentation, numbered lines (Bengali or Latin digits), > quotes, --- rules,
 * | tables |, **bold**, *italic*, `code`.
 */

function inline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*\s][^*]*?)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[2] !== undefined) out.push(<strong key={`${keyPrefix}b${i}`}>{inline(m[2], `${keyPrefix}b${i}`)}</strong>);
    else if (m[3] !== undefined) out.push(<em key={`${keyPrefix}i${i}`}>{m[3]}</em>);
    else if (m[4] !== undefined) out.push(<code key={`${keyPrefix}c${i}`}>{m[4]}</code>);
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function withBreaks(lines: string[], key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  lines.forEach((l, i) => {
    if (i > 0) out.push(<br key={`${key}br${i}`} />);
    out.push(...inline(l.trim(), `${key}l${i}`));
  });
  return out;
}

const BULLET = /^(\s*)[-*•]\s+(.*)$/;
const NUMBERED = /^(\s*)([0-9০-৯]+)[.)।]\s+(.*)$/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }
    const key = `blk${k++}`;

    const h = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (h) {
      const level = h[1].length;
      const content = inline(h[2], key);
      blocks.push(level <= 2 ? <h2 key={key}>{content}</h2> : level === 3 ? <h3 key={key}>{content}</h3> : <h4 key={key}>{content}</h4>);
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key} className="my-6 border-ink-900/10" />);
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quote.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      // a following italic line directly under a quote is usually its translation
      while (i < lines.length && /^\*\(.*\)\*$/.test(lines[i].trim())) {
        quote.push(lines[i].trim());
        i++;
      }
      blocks.push(<blockquote key={key}>{withBreaks(quote, key)}</blockquote>);
      continue;
    }

    if (TABLE_ROW.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && TABLE_ROW.test(lines[i])) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={key} className="no-scrollbar -mx-1 overflow-x-auto px-1">
          <table>
            {head && (
              <thead>
                <tr>{head.map((c, j) => <th key={j}>{inline(c, `${key}h${j}`)}</th>)}</tr>
              </thead>
            )}
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>{r.map((c, j) => <td key={j}>{inline(c, `${key}r${ri}c${j}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (BULLET.test(line) || NUMBERED.test(line)) {
      const items: { depth: number; marker?: string; text: string }[] = [];
      while (i < lines.length && (BULLET.test(lines[i]) || NUMBERED.test(lines[i]))) {
        const b = BULLET.exec(lines[i]);
        const n = NUMBERED.exec(lines[i]);
        const indent = (b?.[1] ?? n?.[1] ?? '').replace(/\t/g, '    ').length;
        items.push({ depth: indent >= 4 ? 1 : 0, marker: n ? `${n[2]}.` : undefined, text: (b ? b[2] : n![3]).trim() });
        i++;
        // continuation lines (indented, not a new item)
        while (i < lines.length && lines[i].trim() && /^\s{2,}/.test(lines[i]) && !BULLET.test(lines[i]) && !NUMBERED.test(lines[i])) {
          items[items.length - 1].text += ' ' + lines[i].trim();
          i++;
        }
      }
      blocks.push(
        <ul key={key} className="!list-none !pl-0">
          {items.map((it, j) => (
            <li key={j} className={`relative ${it.depth ? 'ml-6' : ''} ${it.marker ? 'pl-7' : 'pl-5'}`}>
              <span className="absolute left-0 top-0 font-semibold text-brand-600" aria-hidden>
                {it.marker ?? (it.depth ? '◦' : '•')}
              </span>
              {inline(it.text, `${key}i${j}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // paragraph: gather until blank line or another block
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4})\s/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !BULLET.test(lines[i]) &&
      !NUMBERED.test(lines[i]) &&
      !TABLE_ROW.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(<p key={key}>{withBreaks(para, key)}</p>);
  }

  return <div className="prose-lesson">{blocks}</div>;
}
