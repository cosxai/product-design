import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Chinese typography reaches every element whose language is Chinese, so it needs a way out:
// a subtree marked data-own-typography (a document page) keeps its own type. A rule that
// forgets the exclusion restyles such a page from outside.

const BOUNDARY = ':where(:not([data-own-typography], [data-own-typography] *))';
const read = (f: string) => readFileSync(join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** A selector list split at its own commas, not the ones inside :not(…) or :where(…). */
function topLevel(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of list) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out.map((s) => s.replace(/\s+/g, ' ')).filter(Boolean);
}

function langSelectors(css: string): string[] {
  const out: string[] = [];
  for (const rule of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const sel of topLevel(rule[1]!)) if (sel.includes(':lang(zh)')) out.push(sel);
  }
  return out;
}

describe('Chinese typography and data-own-typography', () => {
  const selectors = [...langSelectors(read('tokens/typography-cjk.css')), ...langSelectors(read('modes.css'))];

  it('finds the rules', () => {
    expect(selectors.length).toBeGreaterThanOrEqual(14);
  });

  it('tests the exclusion on the element each rule styles', () => {
    // The exclusion is the last thing in the selector, on the same compound as :lang(zh):
    // on an ancestor (":lang(zh):where(…) b") it would be tested on <html> and never exclude.
    expect(selectors.filter((s) => !s.endsWith(`:lang(zh)${BOUNDARY}`))).toEqual([]);
  });
});
