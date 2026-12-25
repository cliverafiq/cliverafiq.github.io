// Writes preview/index.html: the built page as one self-contained file for review.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSync } from 'esbuild';
import { inlineAssets } from './lib/inline-assets.mjs';

const SITE = 'https://cliverafiq.github.io';

/** Built scripts load the drawing code when it's needed. One file can't, so fold that code in. */
function readAsset(path) {
  const file = join('dist', path);
  if (!path.endsWith('.js')) return readFileSync(file);
  const { outputFiles } = buildSync({ entryPoints: [file], bundle: true, format: 'esm', minify: true, write: false, logLevel: 'error' });
  return Buffer.from(outputFiles[0].text.replaceAll('</script', '<\\/script'));
}

const html = inlineAssets(readFileSync('dist/index.html', 'utf8'), readAsset)
  .replace(/href="\/([^"]+\.pdf)"/g, `href="${SITE}/$1"`)
  .replace(/<link rel="(?:canonical|icon)"[^>]*>/g, '')
  .replace(/<meta (?:property="og:|name="twitter:)[^>]*>/g, '')
  .replace('</title>', '</title><meta name="claude:search" content="A portfolio site for an engineer. Ten jumper wires and two LEDs spell the name on a breadboard, then reshape into a drawing for each project as the page scrolls, over a new bright color each time. Visitors ring a bell, replay a rocket flight, type to calm the lines and wave at a robot. Also a personal website, resume site or scroll animation.">');
mkdirSync('preview', { recursive: true });
writeFileSync('preview/index.html', html);
console.log(`preview/index.html: ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
