import { useRef, type KeyboardEvent } from 'react';

/*
 * Editing commands for text that takes light formatting (see lib/rich.tsx): wrap or unwrap a selection in bold,
 * italic or gold marks, insert a link, bullet lines — through the browser's own editing so undo keeps working.
 */

type Field = HTMLInputElement | HTMLTextAreaElement;

const isField = (el: EventTarget | null): el is Field => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

/**
 * Replaces the field's text between `from` and `to`, then selects [selFrom, selTo] — through the browser's own
 * editing so Ctrl+Z works and React / react-hook-form see an ordinary input event.
 */
function replace(el: Field, from: number, to: number, text: string, selFrom: number, selTo: number) {
  el.focus();
  el.setSelectionRange(from, to);
  const inserted = typeof document.execCommand === 'function' && document.execCommand('insertText', false, text);
  if (!inserted || el.value.slice(from, from + text.length) !== text) {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
    setter?.call(el, el.value.slice(0, from) + text + el.value.slice(to));
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  el.setSelectionRange(selFrom, selTo);
}

/** Wraps the selection in a mark, or takes the mark off when it's already there. */
function toggleWrap(el: Field, marker: string, placeholder: string) {
  const value = el.value;
  let start = el.selectionStart ?? value.length;
  let end = el.selectionEnd ?? start;
  // Marks must hug their words, so leave surrounding spaces outside.
  while (start < end && /\s/.test(value[start])) start++;
  while (end > start && /\s/.test(value[end - 1])) end--;
  const m = marker.length;
  const selected = value.slice(start, end);

  if (selected.length > 2 * m && selected.startsWith(marker) && selected.endsWith(marker)) {
    const inner = selected.slice(m, -m);
    return replace(el, start, end, inner, start, start + inner.length);
  }
  if (value.slice(start - m, start) === marker && value.slice(end, end + m) === marker) {
    return replace(el, start - m, end + m, selected, start - m, end - m);
  }
  const text = selected || placeholder;
  replace(el, start, end, marker + text + marker, start + m, start + m + text.length);
}

function insertLink(el: Field) {
  const value = el.value;
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? start;
  const label = value.slice(start, end).trim() || 'link text';
  const url = 'https://';
  const text = `[${label}](${url})`;
  const urlAt = start + label.length + 3;
  replace(el, start, end, text, urlAt, urlAt + url.length);
}

/** Starts (or stops) each selected line with "- ". */
function toggleBullets(el: Field) {
  const value = el.value;
  const lineStart = value.lastIndexOf('\n', (el.selectionStart ?? 0) - 1) + 1;
  const nextBreak = value.indexOf('\n', el.selectionEnd ?? 0);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(lineStart, lineEnd).split('\n');
  const bulleted = lines.every((l) => /^\s*[-•]\s/.test(l) || !l.trim());
  const next = lines.map((l) => (bulleted ? l.replace(/^\s*[-•]\s+/, '') : l.trim() ? `- ${l}` : l)).join('\n');
  replace(el, lineStart, lineEnd, next, lineStart, lineStart + next.length);
}

export type FormatAction = 'bold' | 'italic' | 'gold' | 'link' | 'bullets';

function apply(el: Field, action: FormatAction) {
  if (action === 'bold') toggleWrap(el, '**', 'bold text');
  else if (action === 'italic') toggleWrap(el, '_', 'italic text');
  else if (action === 'gold') toggleWrap(el, '==', 'gold text');
  else if (action === 'link') insertLink(el);
  else if (el instanceof HTMLTextAreaElement) toggleBullets(el);
}

const SHORTCUTS: Record<string, FormatAction> = { b: 'bold', i: 'italic', e: 'gold', k: 'link' };

/**
 * Formatting for a group of text fields (an English and a Hindi box): remembers which box was used last so the
 * toolbar acts on it, and adds ⌘/Ctrl + B · I · E · K. Spread `groupProps` on the element that wraps the boxes.
 */
export function useFormatting() {
  const last = useRef<Field | null>(null);
  const group = useRef<HTMLDivElement | null>(null);
  const groupProps = {
    ref: group,
    onFocusCapture: (e: { target: EventTarget | null }) => {
      if (isField(e.target)) last.current = e.target;
    },
    onKeyDownCapture: (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || !isField(e.target)) return;
      const action = SHORTCUTS[e.key.toLowerCase()];
      if (!action) return;
      e.preventDefault();
      apply(e.target, action);
    },
  };
  const run = (action: FormatAction) => {
    // The box holding the cursor (the buttons don't take focus); failing that the last one used, or the English one.
    const active = document.activeElement;
    const inGroup = isField(active) && group.current?.contains(active) ? active : null;
    const fallback = group.current?.querySelector<Field>('input, textarea') ?? null;
    const el = inGroup ?? (last.current?.isConnected ? last.current : fallback);
    if (el) apply(el, action);
  };
  return { groupProps, run };
}
