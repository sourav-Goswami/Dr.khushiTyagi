import { Fragment, type ReactNode } from 'react';

/*
 * Light formatting for text an admin types (site copy, offering descriptions). Deliberately tiny and safe: the
 * text is never treated as HTML, only these marks become elements.
 *
 *   **bold**  or  *bold*      bold (the second is how WhatsApp does it)
 *   _italic_                  italic
 *   ==gold==                  the brand's gold highlight
 *   [label](https://…)        a link (https, mailto:, tel: or a page on this site)
 *   a new line                a line break
 *   "- " or "• " at a line start, in long text    a bullet
 *   an empty line, in long text                   a new paragraph
 */

type Mark = 'b' | 'i' | 'mark';
export type RichNode = string | { mark: Mark; children: RichNode[] } | { link: string; children: RichNode[] } | { br: true };

// Markers may not sit inside a word ("2*3*4", "file_name_here") and must hug their text ("* not this *").
const B = '[\\p{L}\\p{N}]';
const INLINE = new RegExp(
  [
    String.raw`\[([^\]\n]+)\]\(([^)\s]+)\)`, // 1,2 link
    String.raw`\*\*(?=\S)([^\n]+?)(?<=\S)\*\*`, // 3 **bold**
    String.raw`==(?=\S)([^\n]+?)(?<=\S)==`, // 4 ==gold==
    String.raw`(?<!${B}|\*)\*(?=[^\s*])([^\n*]+?)(?<=\S)\*(?!${B}|\*)`, // 5 *bold*
    String.raw`(?<!${B}|_)_(?=[^\s_])([^\n_]+?)(?<=\S)_(?!${B}|_)`, // 6 _italic_
    String.raw`\n`,
  ].join('|'),
  'gu',
);

/** Only links that go somewhere ordinary; anything else stays plain text. */
export function safeHref(href: string): string | null {
  const url = href.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  if (/^\/(?!\/)/.test(url) || url.startsWith('#')) return url;
  return null;
}

export function parseInline(text: string): RichNode[] {
  const out: RichNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    last = at + m[0].length;
    if (m[1] !== undefined) {
      const href = safeHref(m[2]);
      out.push(href ? { link: href, children: parseInline(m[1]) } : m[0]);
    } else if (m[3] !== undefined) out.push({ mark: 'b', children: parseInline(m[3]) });
    else if (m[4] !== undefined) out.push({ mark: 'mark', children: parseInline(m[4]) });
    else if (m[5] !== undefined) out.push({ mark: 'b', children: parseInline(m[5]) });
    else if (m[6] !== undefined) out.push({ mark: 'i', children: parseInline(m[6]) });
    else out.push({ br: true });
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The text without its marks — for page titles, labels read by screen readers, placeholders. */
export function plain(text: string | null | undefined): string {
  if (!text) return '';
  const walk = (nodes: RichNode[]): string => nodes.map((n) => (typeof n === 'string' ? n : 'br' in n ? '\n' : walk(n.children))).join('');
  return walk(parseInline(text));
}

/** Whether the text uses any formatting (so editors only show a preview when it would differ). */
export function hasFormatting(text: string | null | undefined): boolean {
  const marked = (nodes: RichNode[]): boolean => nodes.some((n) => typeof n !== 'string' && !('br' in n));
  return !!text && marked(parseInline(text));
}

export interface RichOptions {
  /** Paragraphs and bullets (descriptions, answers); otherwise one flowing run where new lines are line breaks. */
  block?: boolean;
  /** Inside a link or a button, links would nest — show their label only. */
  links?: boolean;
}

const MARK_CLASS: Record<Mark, string> = {
  b: 'rich-b',
  i: 'rich-i',
  mark: 'rich-mark',
};

function renderNodes(nodes: RichNode[], links: boolean, key = ''): ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`;
    if (typeof n === 'string') return <Fragment key={k}>{n}</Fragment>;
    if ('br' in n) return <br key={k} />;
    const children = renderNodes(n.children, links && !('link' in n), `${k}.`);
    if ('link' in n) {
      if (!links) return <Fragment key={k}>{children}</Fragment>;
      const external = /^https?:/i.test(n.link);
      return (
        <a key={k} href={n.link} className="rich-a" target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
          {children}
        </a>
      );
    }
    if (n.mark === 'b')
      return (
        <strong key={k} className={MARK_CLASS.b}>
          {children}
        </strong>
      );
    if (n.mark === 'i')
      return (
        <em key={k} className={MARK_CLASS.i}>
          {children}
        </em>
      );
    return (
      <mark key={k} className={MARK_CLASS.mark}>
        {children}
      </mark>
    );
  });
}

/** Drops blank lines at the start and end, keeping spaces. */
const trimLines = (text: string) => text.replace(/^(?:[ \t]*\r?\n)+/, '').replace(/(?:\r?\n[ \t]*)+$/, '');

const BULLET = /^\s*(?:[-•]|\*(?=\s))\s+/;

/** Formatted text as React elements. Pass `block` for long text with paragraphs and bullets. */
export function rich(text: string | null | undefined, { block, links = true }: RichOptions = {}): ReactNode {
  // Stray blank lines at either end (easy to paste in) shouldn't show up as empty lines. Spaces stay: headings are
  // built from parts like "Addresses money " + "rarely" + " unlocks.".
  text = text && trimLines(text);
  if (!text) return null;
  if (!block) return renderNodes(parseInline(text), links);

  // Paragraphs are separated by blank lines; within one, consecutive "- " lines form a list.
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .filter((para) => para.trim())
    .map((para, p) => {
      const lines = para.split('\n');
      const groups: { bullets: boolean; lines: string[] }[] = [];
      for (const line of lines) {
        const bullets = BULLET.test(line);
        const current = groups[groups.length - 1];
        if (current && current.bullets === bullets) current.lines.push(line);
        else groups.push({ bullets, lines: [line] });
      }
      return (
        <Fragment key={p}>
          {groups.map((g, gi) =>
            g.bullets ? (
              <ul key={gi} className="rich-ul">
                {g.lines.map((line, li) => (
                  <li key={li}>{renderNodes(parseInline(line.replace(BULLET, '')), links)}</li>
                ))}
              </ul>
            ) : (
              <p key={gi} className="rich-p">
                {renderNodes(parseInline(g.lines.join('\n')), links)}
              </p>
            ),
          )}
        </Fragment>
      );
    });
}

/**
 * Text split into words that keep their formatting — for effects that animate word by word (the manifesto).
 * Each entry is one word's elements; spaces are between entries.
 */
export function richWords(text: string): ReactNode[] {
  type Part = { text: string; marks: (Mark | { link: string })[] };
  const parts: Part[] = [];
  const flatten = (nodes: RichNode[], marks: Part['marks']) => {
    for (const n of nodes) {
      if (typeof n === 'string') parts.push({ text: n, marks });
      else if ('br' in n) parts.push({ text: ' ', marks });
      else flatten(n.children, [...marks, 'link' in n ? { link: n.link } : n.mark]);
    }
  };
  flatten(parseInline(trimLines(text)), []);

  const words: Part[][] = [[]];
  for (const part of parts) {
    part.text.split(/(\s+)/).forEach((chunk) => {
      if (!chunk) return;
      if (/^\s+$/.test(chunk)) words.push([]);
      else words[words.length - 1].push({ text: chunk, marks: part.marks });
    });
  }
  return words
    .filter((w) => w.length)
    .map((word, wi) =>
      word.map((part, pi) => (
        <Fragment key={`${wi}.${pi}`}>
          {part.marks.reduceRight<ReactNode>((inner, mark) => {
            if (typeof mark === 'object') {
              const external = /^https?:/i.test(mark.link);
              return (
                <a href={mark.link} className="rich-a" target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
                  {inner}
                </a>
              );
            }
            if (mark === 'b') return <strong className="rich-b">{inner}</strong>;
            if (mark === 'i') return <em className="rich-i">{inner}</em>;
            return <mark className="rich-mark">{inner}</mark>;
          }, part.text)}
        </Fragment>
      )),
    );
}
