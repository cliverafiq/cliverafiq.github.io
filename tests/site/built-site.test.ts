import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { expect, test } from 'vitest';
import { projects } from '../../src/data/projects';

const html = readFileSync('dist/index.html', 'utf8');
const document = new JSDOM(html).window.document;
const css = [
  ...readdirSync('dist/_astro').filter(f => f.endsWith('.css')).map(f => readFileSync(`dist/_astro/${f}`, 'utf8')),
  ...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]),
].join('\n');

test('page text has no em dashes, middle dots or arrows', () => {
  expect(document.body.textContent).not.toMatch(/—|·|→/);
});
test('the page works before any script runs: every project is there with its name, words and a still drawing', () => {
  expect(document.querySelector('h1')?.textContent).toBe('Clive Rafiq');
  for (const { slug, name, text } of projects) {
    const section = document.getElementById(slug)!;
    expect(section.querySelector('h2 .visually-hidden')?.textContent).toBe(name);
    expect(section.textContent).toContain(text);
    expect(section.querySelectorAll('.still path')).toHaveLength(10);
  }
});
test('every link inside the page has somewhere to go', () => {
  for (const a of document.querySelectorAll('a[href^="#"]')) expect(document.querySelector(a.getAttribute('href')!), a.outerHTML).not.toBeNull();
});
test('controls that only animate stay out of the page without motion', () => {
  expect(css).toMatch(/html:not\(\.live\) \.only-live\s*\{\s*display:\s*none/);
  for (const name of ['ring', 'solve', 'greet']) expect(document.querySelector(`[data-do="${name}"]`)?.closest('.only-live'), name).not.toBeNull();
});
test('reduced motion switches animation off', () => {
  expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  expect(html).toMatch(/prefers-reduced-motion: reduce/);
});
test('fonts are served from the site', () => {
  expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  const files = readdirSync('dist/_astro').join(' ');
  for (const f of ['anybody-latin-wdth-normal', 'atkinson-hyperlegible-next-latin-wght-normal']) expect(files).toContain(f);
});
test('assets ship with the site', () => {
  for (const f of ['favicon.svg', 'og.png', 'Rafiq_Clive_Resume.pdf', 'projects/assistive-wearable.jpg']) expect(existsSync(`dist/${f}`), f).toBe(true);
});
test('axe finds no violations it can check without a browser', async () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(readFileSync('node_modules/axe-core/axe.min.js', 'utf8'));
  const axe = (dom.window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<{ violations: { id: string }[] }> } }).axe;
  const result = await axe.run(dom.window.document as unknown as Document, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations.map(v => v.id)).toEqual([]);
});
