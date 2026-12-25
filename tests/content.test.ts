import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { headings } from '../src/data/headings';
import { profile } from '../src/data/profile';
import { projects } from '../src/data/projects';
import { floods } from '../src/styles/tokens';
import { scenes } from '../src/wires/scenes';

test('every section has a drawing, a color and a fitted heading', () => {
  const slugs = projects.map(p => p.slug);
  expect(new Set(slugs).size).toBe(10);
  expect(['top', ...slugs, 'contact']).toEqual(Object.keys(scenes));
  expect(Object.keys(floods).sort()).toEqual(Object.keys(scenes).sort());
  for (const { slug, name } of projects) expect(headings[slug].words, slug).toHaveLength(name.split(' ').length);
});
test('figures match the resume', () => {
  const text = Object.fromEntries(projects.map(p => [p.slug, p.text]));
  expect(text['bfi-finance']).toMatch(/two weeks.*6,000 loan officers/);
  expect(text.physioactive).toMatch(/10,000\+ customer messages.*fell 77%/);
  expect(text['mri-denoising']).toMatch(/3,000 MRI slices.*851 to 81/);
  expect(text.postman).toMatch(/up to 22%/);
  expect(text.techtrek).toMatch(/30 local students/);
  expect(projects.find(p => p.slug === 'slackdb')?.award).toBe('AutoDB track winner');
});
test('links use https, and SlackDB keeps its code and demo', () => {
  for (const { href } of projects.flatMap(p => p.links)) expect(href).toMatch(/^https:\/\//);
  expect(projects.find(p => p.slug === 'slackdb')?.links).toEqual([
    { label: 'Code', href: 'https://github.com/AayushP123/slackdb' }, { label: 'Demo', href: 'https://slackdb.vercel.app/' },
  ]);
  expect(existsSync(`public${profile.resumePath}`)).toBe(true);
});
test('copy has no em dashes, middle dots or arrows', () => {
  expect(JSON.stringify({ projects, profile })).not.toMatch(/—|·|→/);
});
