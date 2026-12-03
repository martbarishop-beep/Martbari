import React from 'react';
import DOMPurify from 'dompurify';
import { cn } from '../lib/utils';

export interface RichDescriptionProps {
  content: string | null | undefined;
  className?: string;
}

const ALLOWED_HTML_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'div',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'mark',
  'sub',
  'sup',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
];

const FORBIDDEN_HTML_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'input',
  'textarea',
  'button',
  'select',
  'option',
  'meta',
  'link',
  'base',
  'img',
];

const BLOCK_TAG_SET = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'div',
  'ul',
  'ol',
  'blockquote',
  'pre',
  'hr',
  'table',
]);

const HTML_TAG_DETECT_RE =
  /<\/?(?:p|div|span|br|hr|h[1-6]|ul|ol|li|strong|b|em|i|u|s|del|mark|sub|sup|blockquote|pre|code|a|table|thead|tbody|tr|th|td|font|section|article)\b[^>]*>/i;

const ESCAPED_HTML_TAG_DETECT_RE =
  /&lt;\/?(?:p|div|span|br|hr|h[1-6]|ul|ol|li|strong|b|em|i|u|s|del|mark|blockquote|pre|code|a|font|table|thead|tbody|tr|th|td)\b[^&]*&gt;/i;

const MD_HEADING_RE = /^\s*(#{1,6})(?:\s+|(?=[^\x00-\x7F]))(.+?)\s*#*$/;
const MD_UL_RE = /^\s*(?:[-*]\s+|[•▪●]\s*)(.+)$/;
const MD_OL_RE = /^\s*(?:\d+|[০-৯]+)[.)]\s+(.+)$/;
const MD_QUOTE_RE = /^\s*>\s?(.*)$/;
const MD_HR_RE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

export function isSafeHref(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function decodeHtmlEntitiesPass(input: string): string {
  return input
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&lt;|&#60;|&#x3c;/gi, '<')
    .replace(/&gt;|&#62;|&#x3e;/gi, '>')
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

function normalizeIncomingContent(raw: string): string {
  let text = raw.replace(/\r\n?/g, '\n');
  for (let pass = 0; pass < 2; pass += 1) {
    if (ESCAPED_HTML_TAG_DETECT_RE.test(text)) {
      text = decodeHtmlEntitiesPass(text);
    } else {
      break;
    }
  }
  return text.replace(/\u00a0/g, ' ');
}

function renderInlineMarkdown(text: string, keyPrefix: string, depth = 0): React.ReactNode[] {
  if (!text) return [];
  if (depth > 4) return [text];

  // Combined left-to-right token regex:
  // 1: inline code `...`
  // 2-3: markdown link [label](url)
  // 4: bold+italic ***...***
  // 5: bold **...**
  // 6: bold __...__
  // 7: italic *...*
  const tokenRe =
    /`([^`\n]+?)`|\[([^\]\n]+)\]\(([^)\s\n]+)\)|\*\*\*([^*\n]+?)\*\*\*|\*\*([^*\n]+?)\*\*|__([^_\n]+?)__|\*([^\s*](?:[^*\n]*?[^\s*])?)\*/g;

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }

    const k = `${keyPrefix}-${tokenIdx++}`;
    if (match[1] !== undefined) {
      nodes.push(
        <code
          key={k}
          className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[0.875em] text-[#0F1A2C]"
        >
          {match[1]}
        </code>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const safeUrl = isSafeHref(match[3]);
      if (safeUrl) {
        const isExternal = /^https?:\/\//i.test(safeUrl);
        nodes.push(
          <a
            key={k}
            href={safeUrl}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#F47125] underline underline-offset-2 hover:text-[#D95F18]"
          >
            {renderInlineMarkdown(match[2], `${k}-a`, depth + 1)}
          </a>,
        );
      } else {
        nodes.push(match[2]);
      }
    } else if (match[4] !== undefined && match[4].trim()) {
      nodes.push(
        <strong key={k} className="font-bold text-[#0F1A2C]">
          <em>{renderInlineMarkdown(match[4], `${k}-bi`, depth + 1)}</em>
        </strong>,
      );
    } else if (match[5] !== undefined && match[5].trim()) {
      nodes.push(
        <strong key={k} className="font-bold text-[#0F1A2C]">
          {renderInlineMarkdown(match[5], `${k}-b`, depth + 1)}
        </strong>,
      );
    } else if (match[6] !== undefined && match[6].trim()) {
      nodes.push(
        <strong key={k} className="font-bold text-[#0F1A2C]">
          {renderInlineMarkdown(match[6], `${k}-u`, depth + 1)}
        </strong>,
      );
    } else if (match[7] !== undefined && match[7].trim()) {
      nodes.push(
        <em key={k} className="italic">
          {renderInlineMarkdown(match[7], `${k}-i`, depth + 1)}
        </em>,
      );
    } else {
      nodes.push(match[0]);
    }

    lastIdx = tokenRe.lastIndex;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'element'; tag: string; href?: string; children: InlineToken[] };

function renderInlineTokens(
  tokens: InlineToken[],
  keyPrefix: string,
  insideCode = false,
): React.ReactNode[] {
  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}-${idx}`;
    if (tok.kind === 'text') {
      return insideCode ? tok.text : renderInlineMarkdown(tok.text, k);
    }

    const children = renderInlineTokens(
      tok.children,
      k,
      insideCode || tok.tag === 'code' || tok.tag === 'pre',
    );

    switch (tok.tag) {
      case 'strong':
      case 'b':
        return (
          <strong key={k} className="font-bold text-[#0F1A2C]">
            {children}
          </strong>
        );
      case 'em':
      case 'i':
        return (
          <em key={k} className="italic">
            {children}
          </em>
        );
      case 'u':
        return (
          <u key={k} className="underline underline-offset-2">
            {children}
          </u>
        );
      case 's':
      case 'del':
        return (
          <del key={k} className="line-through text-[#5B6577]/80">
            {children}
          </del>
        );
      case 'mark':
        return (
          <mark key={k} className="rounded bg-[#FFF4EC] px-1 text-[#0F1A2C]">
            {children}
          </mark>
        );
      case 'sub':
        return <sub key={k}>{children}</sub>;
      case 'sup':
        return <sup key={k}>{children}</sup>;
      case 'code':
        return (
          <code
            key={k}
            className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[0.875em] text-[#0F1A2C]"
          >
            {children}
          </code>
        );
      case 'a': {
        const safeUrl = isSafeHref(tok.href);
        if (!safeUrl) return <React.Fragment key={k}>{children}</React.Fragment>;
        const isExternal = /^https?:\/\//i.test(safeUrl);
        return (
          <a
            key={k}
            href={safeUrl}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="font-medium text-[#F47125] underline underline-offset-2 hover:text-[#D95F18]"
          >
            {children}
          </a>
        );
      }
      default:
        return <React.Fragment key={k}>{children}</React.Fragment>;
    }
  });
}

function getInlinePlainText(tokens: InlineToken[]): string {
  return tokens
    .map((t) => (t.kind === 'text' ? t.text : getInlinePlainText(t.children)))
    .join('');
}

function stripLeadingCharsFromTokens(tokens: InlineToken[], count: number): InlineToken[] {
  let remaining = count;
  const result: InlineToken[] = [];

  for (const tok of tokens) {
    if (remaining <= 0) {
      result.push(tok);
      continue;
    }
    if (tok.kind === 'text') {
      if (tok.text.length <= remaining) {
        remaining -= tok.text.length;
      } else {
        result.push({ kind: 'text', text: tok.text.slice(remaining) });
        remaining = 0;
      }
    } else {
      const len = getInlinePlainText(tok.children).length;
      if (len <= remaining) {
        remaining -= len;
      } else {
        const strippedChildren = stripLeadingCharsFromTokens(tok.children, remaining);
        remaining = 0;
        if (strippedChildren.length > 0) {
          result.push({ ...tok, children: strippedChildren });
        }
      }
    }
  }

  return result;
}

function stripTrailingCharsFromTokens(tokens: InlineToken[], count: number): InlineToken[] {
  if (count <= 0) return tokens;
  let remaining = count;
  const reversed: InlineToken[] = [];

  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const tok = tokens[i];
    if (remaining <= 0) {
      reversed.push(tok);
      continue;
    }
    if (tok.kind === 'text') {
      if (tok.text.length <= remaining) {
        remaining -= tok.text.length;
      } else {
        reversed.push({ kind: 'text', text: tok.text.slice(0, tok.text.length - remaining) });
        remaining = 0;
      }
    } else {
      const len = getInlinePlainText(tok.children).length;
      if (len <= remaining) {
        remaining -= len;
      } else {
        const strippedChildren = stripTrailingCharsFromTokens(tok.children, remaining);
        remaining = 0;
        if (strippedChildren.length > 0) {
          reversed.push({ ...tok, children: strippedChildren });
        }
      }
    }
  }

  return reversed.reverse();
}

/**
 * Collect inline DOM child nodes and split them into logical lines on <br> and '\n'
 * so pasted Markdown inside <p> / <div> / <span> converts cleanly into Headings & Lists.
 */
function domChildrenToLines(nodes: NodeList | Node[]): InlineToken[][] {
  const lines: InlineToken[][] = [[]];

  const appendTextWithNewlines = (text: string, wrappers: Array<{ tag: string; href?: string }>) => {
    const parts = text.split('\n');
    parts.forEach((part, partIdx) => {
      if (partIdx > 0) {
        lines.push([]);
      }
      if (!part) return;
      let token: InlineToken = { kind: 'text', text: part };
      for (let i = wrappers.length - 1; i >= 0; i -= 1) {
        token = {
          kind: 'element',
          tag: wrappers[i].tag,
          href: wrappers[i].href,
          children: [token],
        };
      }
      lines[lines.length - 1].push(token);
    });
  };

  const walk = (node: Node, wrappers: Array<{ tag: string; href?: string }>) => {
    if (node.nodeType === Node.TEXT_NODE) {
      appendTextWithNewlines(node.textContent || '', wrappers);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'br') {
      lines.push([]);
      return;
    }

    // Unwrap decorative <span> while keeping semantic inline tags
    if (tag === 'span') {
      Array.from(el.childNodes).forEach((child) => walk(child, wrappers));
      return;
    }

    const nextWrappers =
      tag === 'a'
        ? [...wrappers, { tag, href: el.getAttribute('href') || undefined }]
        : [...wrappers, { tag }];

    Array.from(el.childNodes).forEach((child) => walk(child, nextWrappers));
  };

  Array.from(nodes).forEach((n) => walk(n, []));
  return lines;
}

type NormalizedBlock =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; tokens: InlineToken[] }
  | { kind: 'paragraph-lines'; lines: InlineToken[][] }
  | { kind: 'ul-item'; tokens: InlineToken[] }
  | { kind: 'ol-item'; tokens: InlineToken[] }
  | { kind: 'quote-line'; tokens: InlineToken[] }
  | { kind: 'hr' }
  | { kind: 'raw-node'; node: React.ReactNode };

function hasBlockElementDescendant(el: HTMLElement): boolean {
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = (child as HTMLElement).tagName.toLowerCase();
      if (BLOCK_TAG_SET.has(tag)) return true;
      if (hasBlockElementDescendant(child as HTMLElement)) return true;
    }
  }
  return false;
}

function classifyLinesToBlocks(
  lines: InlineToken[][],
  keepConsecutivePlainLinesTogether: boolean,
): NormalizedBlock[] {
  const blocks: NormalizedBlock[] = [];
  let plainLineBuffer: InlineToken[][] = [];

  const flushPlainBuffer = () => {
    if (plainLineBuffer.length > 0) {
      blocks.push({ kind: 'paragraph-lines', lines: plainLineBuffer });
      plainLineBuffer = [];
    }
  };

  for (const lineTokens of lines) {
    const plain = getInlinePlainText(lineTokens);
    const trimmed = plain.trim();

    if (!trimmed) {
      flushPlainBuffer();
      continue;
    }

    if (MD_HR_RE.test(plain)) {
      flushPlainBuffer();
      blocks.push({ kind: 'hr' });
      continue;
    }

    const headingMatch = plain.match(MD_HEADING_RE);
    if (headingMatch) {
      flushPlainBuffer();
      const level = Math.min(6, Math.max(1, headingMatch[1].length)) as 1 | 2 | 3 | 4 | 5 | 6;
      const contentStartIdx = plain.indexOf(headingMatch[2]);
      const trailingHashesMatch = plain.match(/\s*#+$/);
      const trailingStrip = trailingHashesMatch ? trailingHashesMatch[0].length : 0;
      let stripped = stripLeadingCharsFromTokens(lineTokens, contentStartIdx);
      if (trailingStrip > 0) {
        stripped = stripTrailingCharsFromTokens(stripped, trailingStrip);
      }
      blocks.push({ kind: 'heading', level, tokens: stripped });
      continue;
    }

    const ulMatch = plain.match(MD_UL_RE);
    if (ulMatch) {
      flushPlainBuffer();
      const contentStartIdx = plain.indexOf(ulMatch[1]);
      blocks.push({
        kind: 'ul-item',
        tokens: stripLeadingCharsFromTokens(lineTokens, contentStartIdx),
      });
      continue;
    }

    const olMatch = plain.match(MD_OL_RE);
    if (olMatch) {
      flushPlainBuffer();
      const contentStartIdx = plain.indexOf(olMatch[2]);
      blocks.push({
        kind: 'ol-item',
        tokens: stripLeadingCharsFromTokens(lineTokens, contentStartIdx),
      });
      continue;
    }

    const quoteMatch = plain.match(MD_QUOTE_RE);
    if (quoteMatch) {
      flushPlainBuffer();
      const markerMatch = plain.match(/^\s*>\s?/);
      const markerLen = markerMatch ? markerMatch[0].length : 1;
      blocks.push({
        kind: 'quote-line',
        tokens: stripLeadingCharsFromTokens(lineTokens, markerLen),
      });
      continue;
    }

    plainLineBuffer.push(lineTokens);
    if (!keepConsecutivePlainLinesTogether) {
      flushPlainBuffer();
    }
  }

  flushPlainBuffer();
  return blocks;
}

function renderHeadingElement(
  level: 1 | 2 | 3 | 4 | 5 | 6,
  children: React.ReactNode,
  key: string,
): React.ReactElement {
  const classes: Record<number, string> = {
    1: 'text-xl sm:text-2xl font-bold text-[#0F1A2C] mt-5 mb-2.5 first:mt-0',
    2: 'text-lg sm:text-xl font-bold text-[#0F1A2C] mt-5 mb-2 first:mt-0',
    3: 'text-base sm:text-lg font-bold text-[#0F1A2C] mt-4 mb-1.5 first:mt-0',
    4: 'text-base font-bold text-[#0F1A2C] mt-3.5 mb-1.5 first:mt-0',
    5: 'text-sm font-bold text-[#0F1A2C] mt-3 mb-1 first:mt-0',
    6: 'text-sm font-semibold text-[#0F1A2C] mt-3 mb-1 first:mt-0',
  };

  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  return React.createElement(Tag, { key, className: classes[level] }, children);
}

function renderDomList(el: HTMLElement, ordered: boolean, key: string): React.ReactNode {
  const items = Array.from(el.children)
    .filter((child) => child.tagName.toLowerCase() === 'li')
    .map((li, idx) => {
      const liEl = li as HTMLElement;
      const itemKey = `${key}-li-${idx}`;
      if (hasBlockElementDescendant(liEl)) {
        const blocks = domNodesToBlocks(Array.from(liEl.childNodes), itemKey);
        return (
          <li key={itemKey} className="leading-relaxed">
            {renderNormalizedBlocks(blocks, itemKey)}
          </li>
        );
      }
      const lines = domChildrenToLines(liEl.childNodes);
      return (
        <li key={itemKey} className="leading-relaxed">
          {lines.map((lineTokens, lineIdx) => (
            <React.Fragment key={`${itemKey}-${lineIdx}`}>
              {lineIdx > 0 && <br />}
              {renderInlineTokens(lineTokens, `${itemKey}-${lineIdx}`)}
            </React.Fragment>
          ))}
        </li>
      );
    });

  if (items.length === 0) return null;

  return ordered ? (
    <ol key={key} className="my-3 list-decimal space-y-1.5 pl-6 text-[#5B6577] marker:font-semibold marker:text-[#0F1A2C]">
      {items}
    </ol>
  ) : (
    <ul key={key} className="my-3 list-disc space-y-1.5 pl-6 text-[#5B6577] marker:text-[#F47125]">
      {items}
    </ul>
  );
}

function renderDomTable(el: HTMLElement, key: string): React.ReactNode {
  const rows = Array.from(el.querySelectorAll('tr'));
  if (rows.length === 0) return null;

  return (
    <div key={key} className="my-4 overflow-x-auto rounded-[10px] border border-[#17263E]/10">
      <table className="w-full text-left text-sm">
        <tbody className="divide-y divide-[#17263E]/10">
          {rows.map((tr, rIdx) => {
            const cells = Array.from(tr.children).filter((c) => {
              const t = c.tagName.toLowerCase();
              return t === 'th' || t === 'td';
            });
            return (
              <tr key={`${key}-r-${rIdx}`} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]'}>
                {cells.map((cell, cIdx) => {
                  const isHeader = cell.tagName.toLowerCase() === 'th';
                  const lines = domChildrenToLines(cell.childNodes);
                  const content = lines.map((lt, li) => (
                    <React.Fragment key={`${key}-${rIdx}-${cIdx}-${li}`}>
                      {li > 0 && <br />}
                      {renderInlineTokens(lt, `${key}-${rIdx}-${cIdx}-${li}`)}
                    </React.Fragment>
                  ));
                  return isHeader ? (
                    <th
                      key={`${key}-c-${cIdx}`}
                      className="px-4 py-2.5 font-semibold text-[#0F1A2C]"
                    >
                      {content}
                    </th>
                  ) : (
                    <td key={`${key}-c-${cIdx}`} className="px-4 py-2.5 text-[#5B6577]">
                      {content}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function domNodesToBlocks(nodes: Node[], keyPrefix: string): NormalizedBlock[] {
  const blocks: NormalizedBlock[] = [];
  let looseInlineNodes: Node[] = [];

  const flushLooseInline = () => {
    if (looseInlineNodes.length === 0) return;
    const lines = domChildrenToLines(looseInlineNodes);
    blocks.push(...classifyLinesToBlocks(lines, true));
    looseInlineNodes = [];
  };

  nodes.forEach((node, idx) => {
    const k = `${keyPrefix}-n-${idx}`;
    if (node.nodeType === Node.TEXT_NODE) {
      looseInlineNodes.push(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (!BLOCK_TAG_SET.has(tag)) {
      looseInlineNodes.push(el);
      return;
    }

    flushLooseInline();

    if (tag === 'hr') {
      blocks.push({ kind: 'hr' });
      return;
    }

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6;
      const lines = domChildrenToLines(el.childNodes);
      const combinedTokens = lines.flatMap((line, lineIdx) =>
        lineIdx === 0 ? line : [{ kind: 'text' as const, text: ' ' }, ...line],
      );
      if (getInlinePlainText(combinedTokens).trim()) {
        blocks.push({ kind: 'heading', level, tokens: combinedTokens });
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const listNode = renderDomList(el, tag === 'ol', k);
      if (listNode) blocks.push({ kind: 'raw-node', node: listNode });
      return;
    }

    if (tag === 'pre') {
      const codeText = el.textContent || '';
      if (codeText.trim()) {
        blocks.push({
          kind: 'raw-node',
          node: (
            <pre
              key={k}
              className="my-3 overflow-x-auto rounded-[10px] border border-[#17263E]/10 bg-[#F5F7FA] p-3.5 font-mono text-xs text-[#0F1A2C]"
            >
              <code>{codeText}</code>
            </pre>
          ),
        });
      }
      return;
    }

    if (tag === 'blockquote') {
      if (hasBlockElementDescendant(el)) {
        const innerBlocks = domNodesToBlocks(Array.from(el.childNodes), `${k}-bq`);
        blocks.push({
          kind: 'raw-node',
          node: (
            <blockquote
              key={k}
              className="my-3 rounded-r-[10px] border-l-4 border-[#F47125]/70 bg-[#F5F7FA] py-2.5 pl-4 pr-3 text-[#334155]"
            >
              {renderNormalizedBlocks(innerBlocks, `${k}-bq`)}
            </blockquote>
          ),
        });
      } else {
        const lines = domChildrenToLines(el.childNodes);
        lines.forEach((lt) => {
          if (getInlinePlainText(lt).trim()) {
            blocks.push({ kind: 'quote-line', tokens: lt });
          }
        });
      }
      return;
    }

    if (tag === 'table') {
      const tableNode = renderDomTable(el, k);
      if (tableNode) blocks.push({ kind: 'raw-node', node: tableNode });
      return;
    }

    // <p> or <div>
    if (hasBlockElementDescendant(el)) {
      blocks.push(...domNodesToBlocks(Array.from(el.childNodes), `${k}-sub`));
    } else {
      const lines = domChildrenToLines(el.childNodes);
      blocks.push(...classifyLinesToBlocks(lines, true));
    }
  });

  flushLooseInline();
  return blocks;
}

function renderNormalizedBlocks(blocks: NormalizedBlock[], keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let i = 0;

  while (i < blocks.length) {
    const block = blocks[i];
    const k = `${keyPrefix}-b-${i}`;

    if (block.kind === 'ul-item') {
      const items: InlineToken[][] = [];
      while (i < blocks.length && blocks[i].kind === 'ul-item') {
        items.push((blocks[i] as { kind: 'ul-item'; tokens: InlineToken[] }).tokens);
        i += 1;
      }
      out.push(
        <ul key={k} className="my-3 list-disc space-y-1.5 pl-6 text-[#5B6577] marker:text-[#F47125]">
          {items.map((tokens, idx) => (
            <li key={`${k}-li-${idx}`} className="leading-relaxed">
              {renderInlineTokens(tokens, `${k}-li-${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (block.kind === 'ol-item') {
      const items: InlineToken[][] = [];
      while (i < blocks.length && blocks[i].kind === 'ol-item') {
        items.push((blocks[i] as { kind: 'ol-item'; tokens: InlineToken[] }).tokens);
        i += 1;
      }
      out.push(
        <ol
          key={k}
          className="my-3 list-decimal space-y-1.5 pl-6 text-[#5B6577] marker:font-semibold marker:text-[#0F1A2C]"
        >
          {items.map((tokens, idx) => (
            <li key={`${k}-li-${idx}`} className="leading-relaxed">
              {renderInlineTokens(tokens, `${k}-li-${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    if (block.kind === 'quote-line') {
      const lines: InlineToken[][] = [];
      while (i < blocks.length && blocks[i].kind === 'quote-line') {
        lines.push((blocks[i] as { kind: 'quote-line'; tokens: InlineToken[] }).tokens);
        i += 1;
      }
      out.push(
        <blockquote
          key={k}
          className="my-3 rounded-r-[10px] border-l-4 border-[#F47125]/70 bg-[#F5F7FA] py-2.5 pl-4 pr-3 text-[#334155]"
        >
          {lines.map((lt, idx) => (
            <React.Fragment key={`${k}-q-${idx}`}>
              {idx > 0 && <br />}
              {renderInlineTokens(lt, `${k}-q-${idx}`)}
            </React.Fragment>
          ))}
        </blockquote>,
      );
      continue;
    }

    if (block.kind === 'heading') {
      out.push(
        renderHeadingElement(block.level, renderInlineTokens(block.tokens, k), k),
      );
    } else if (block.kind === 'paragraph-lines') {
      out.push(
        <p key={k} className="my-2.5 leading-relaxed text-[#5B6577] first:mt-0 last:mb-0">
          {block.lines.map((lt, lineIdx) => (
            <React.Fragment key={`${k}-p-${lineIdx}`}>
              {lineIdx > 0 && <br />}
              {renderInlineTokens(lt, `${k}-p-${lineIdx}`)}
            </React.Fragment>
          ))}
        </p>,
      );
    } else if (block.kind === 'hr') {
      out.push(<hr key={k} className="my-4 border-t border-[#17263E]/10" />);
    } else if (block.kind === 'raw-node') {
      out.push(block.node);
    }

    i += 1;
  }

  return out;
}

function parseContentToReact(raw: string): React.ReactNode[] {
  const normalized = normalizeIncomingContent(raw);
  if (!normalized.trim()) return [];

  if (HTML_TAG_DETECT_RE.test(normalized)) {
    const fragment = DOMPurify.sanitize(normalized, {
      ALLOWED_TAGS: ALLOWED_HTML_TAGS,
      ALLOWED_ATTR: ['href', 'target', 'rel'],
      FORBID_TAGS: FORBIDDEN_HTML_TAGS,
      FORBID_ATTR: ['style', 'class', 'id'],
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      RETURN_DOM_FRAGMENT: true,
    }) as unknown as DocumentFragment;

    const blocks = domNodesToBlocks(Array.from(fragment.childNodes), 'html');
    return renderNormalizedBlocks(blocks, 'html');
  }

  // Pure Markdown or plain text (split by blank lines, preserve single line breaks inside paragraphs)
  const rawLines = normalized.split('\n');
  const lineTokens: InlineToken[][] = rawLines.map((line) =>
    line ? [{ kind: 'text', text: line }] : [],
  );
  const blocks = classifyLinesToBlocks(lineTokens, true);
  return renderNormalizedBlocks(blocks, 'md');
}

export const RichDescription: React.FC<RichDescriptionProps> = ({ content, className }) => {
  if (!content || !content.trim()) return null;
  const rendered = parseContentToReact(content);
  if (rendered.length === 0) return null;

  return (
    <div className={cn('max-w-none text-base leading-relaxed text-[#5B6577] break-words', className)}>
      {rendered}
    </div>
  );
};
