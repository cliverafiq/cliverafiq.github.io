import './controls';

/** Turns the moving version of the page on and off. The still version is the page as it was served. */
const root = document.documentElement;
const canvas = document.querySelector<HTMLCanvasElement>('#wires')!;
const motion = document.querySelector<HTMLButtonElement>('[data-do="motion"]')!;
let stop: (() => void) | null = null;

async function start(): Promise<void> {
  root.classList.add('live');
  label();
  // The canvas is replaced each time, because a disposed WebGL canvas can't be used again.
  try {
    const { startStage } = await import('./stage');
    if (!root.classList.contains('live')) return;
    stop = startStage(document.querySelector<HTMLCanvasElement>('#wires')!, performance.now() > 2200);
  } catch {
    root.classList.remove('live');
    motion.hidden = true;
  }
}

function label(): void {
  motion.textContent = root.classList.contains('live') ? 'Stop motion' : 'Start motion';
}

function keepPlace(change: () => void): void {
  // Sections change height with the layout, so stay on the same one.
  const sections = [...document.querySelectorAll('[data-scene]')];
  const here = sections.filter(s => s.getBoundingClientRect().top < window.innerHeight / 2).pop();
  change();
  here?.scrollIntoView({ behavior: 'instant', block: 'start' });
}

motion.addEventListener('click', () => {
  const on = !root.classList.contains('live');
  try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch { /* Private windows may refuse; the button still works. */ }
  if (on) {
    keepPlace(() => root.classList.add('live'));
    void start();
  } else {
    stop?.();
    stop = null;
    canvasFresh();
    keepPlace(() => root.classList.remove('live'));
    label();
  }
});

function canvasFresh(): void {
  const old = document.querySelector<HTMLCanvasElement>('#wires') ?? canvas;
  old.replaceWith(old.cloneNode());
}

const menu = document.querySelector<HTMLDetailsElement>('.menu');
menu?.addEventListener('click', event => { if ((event.target as Element).closest('a')) menu.open = false; });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.open) { menu.open = false; menu.querySelector('summary')?.focus(); }
});
document.addEventListener('pointerdown', event => { if (menu?.open && !menu.contains(event.target as Node)) menu.open = false; });

const webgl = 'WebGL2RenderingContext' in window;
motion.hidden = !webgl;
label();
if (root.classList.contains('live')) void start();
