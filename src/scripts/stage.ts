import { clamp, ramp, smooth } from '../wires/geometry';
import { Rig, type Shot, type Stage } from '../wires/rig';
import { scenes, type SceneId } from '../wires/scenes';
import { preludeScene } from '../wires/scenes/prelude';
import { View } from '../wires/view';
import { floods } from '../styles/tokens';
import { frame, tap } from './controls';

interface Section {
  id: SceneId;
  element: HTMLElement;
  stage: Stage;
  /** Where the section starts down the page, and how tall it is. */
  top: number;
  height: number;
  /** How tall its pinned panel is: the window's height, or more when the words need it. */
  pin: number;
  words: HTMLElement;
  letters: { element: HTMLElement; stretch: number }[];
  /** How far each letter of the heading has stretched, so it is only set when it changes. */
  stretched: number;
  lip: SVGPathElement | null;
}

const LETTER_LAG = 0.55;
/** Seconds the wires take to come in and spell the name. */
const OPENING = 2.3;

/** Runs the show: turns the scroll position into a pair of scenes and draws the wires over the page. */
export function startStage(canvas: HTMLCanvasElement, late: boolean): () => void {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const view = new View(canvas, small);
  const rig = new Rig();
  const elements = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
  let sections: Section[] = [];
  /** The window's height with the browser's own bars showing. */
  let screen = 1;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);

  function measure() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    rig.width = width;
    rig.height = height;
    view.resize(width, height, ratio);
    // Where the words don't fit the window, the section gets that much longer, so they can scroll into view.
    const panels = elements.map(element => element.querySelector<HTMLElement>('.front')!.offsetHeight);
    screen = Math.min(...panels);
    elements.forEach((element, i) => element.style.setProperty('--extra', `${panels[i]! - screen}px`));
    sections = elements.map((element): Section => {
      const box = element.getBoundingClientRect();
      const front = element.querySelector<HTMLElement>('.front')!;
      const frontBox = front.getBoundingClientRect();
      const stageBox = element.querySelector<HTMLElement>('.stage')!.getBoundingClientRect();
      const words = element.querySelector<HTMLElement>('.words')!;
      const above = words.getBoundingClientRect().top >= stageBox.bottom - 1;
      return {
        id: element.id as SceneId, element, words, pin: frontBox.height,
        // Measured against the pinned panel, so it holds wherever the page is scrolled.
        stage: { x: stageBox.left - frontBox.left, y: stageBox.top - frontBox.top, width: stageBox.width, height: stageBox.height, floor: above ? stageBox.bottom - frontBox.top : Infinity },
        top: box.top + window.scrollY, height: box.height,
        letters: [...element.querySelectorAll<HTMLElement>('.word')].flatMap(word => {
          const stretch = Number(getComputedStyle(word).getPropertyValue('--stretch'));
          return [...word.querySelectorAll<HTMLElement>('.letter')].map(letter => ({ element: letter, stretch }));
        }),
        stretched: -1,
        lip: element.querySelector<SVGPathElement>('.lip path'),
      };
    });
  }

  const shot = (section: Section, progress: number, slip = 0): Shot =>
    ({ scene: scenes[section.id], stage: slip ? { ...section.stage, y: section.stage.y - slip, floor: section.stage.floor - slip } : section.stage, progress });

  // ---- Pointer ------------------------------------------------------------------------------
  let lastMove = 0;
  let mouse = { x: 0, y: 0 };
  const move = (event: PointerEvent) => {
    const now = performance.now();
    const dt = Math.max(8, now - lastMove) / 1000;
    rig.point(event.clientX, event.clientY, clamp((event.clientX - mouse.x) / dt, -2500, 2500), clamp((event.clientY - mouse.y) / dt, -2500, 2500));
    mouse = { x: event.clientX, y: event.clientY };
    lastMove = now;
  };
  const leave = () => rig.release();
  const press = (event: PointerEvent) => {
    if ((event.target as Element).closest('a, button, input, label, details, dialog')) return;
    rig.pluck(small ? 1300 : 2200, event.clientX, event.clientY);
    tap(active);
  };
  /** Ends every listener at once when the motion is switched off. */
  const quit = new AbortController();
  const listen = { passive: true, signal: quit.signal };
  window.addEventListener('pointermove', move, listen);
  window.addEventListener('pointerdown', press, listen);
  window.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') leave(); }, listen);
  window.addEventListener('pointercancel', leave, listen);
  document.documentElement.addEventListener('pointerleave', leave, listen);

  // ---- Every frame --------------------------------------------------------------------------
  const bar = document.querySelector<HTMLElement>('.bar')!;
  const theme = document.querySelector('meta[name="theme-color"]');
  let barOver: SceneId | null = null;
  let active: SceneId = 'top';
  let before = performance.now();
  let scrollBefore = window.scrollY;
  let rush = 0;
  let running = true;
  let request = 0;
  let slow = 0;
  /** 0 to 1 while the wires come in and spell the name. */
  let opening = late || window.scrollY > 40 ? 1 : 0;

  function tick(now: number) {
    if (!running) return;
    request = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    // Drop the resolution, never the motion, on devices that can't keep up.
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; view.resize(rig.width, rig.height, ratio); }
    if (now - lastMove > 1400) rig.release();

    const scroll = window.scrollY;
    rush += ((scroll - scrollBefore) / Math.max(dt, 0.008) - rush) * 0.12;
    scrollBefore = scroll;

    let i = sections.length - 1;
    while (i > 0 && scroll < sections[i]!.top) i--;
    const here = sections[i]!;
    const next = sections[i + 1] ?? null;
    const hold = here.height - here.pin;
    const progress = hold > 1 ? clamp((scroll - here.top) / hold) : 1;
    const change = next ? clamp((scroll - (next.top - screen)) / screen) : 0;
    // A panel taller than the window scrolls its last lines into view before the next section arrives.
    const slip = clamp(scroll - here.top - hold, 0, here.pin - screen);

    // Someone who jumps straight to a project skips the opening.
    if (i > 0) opening = 1;
    if (opening < 1) {
      // The name forms by itself. Scrolling away hurries it along.
      opening = Math.min(1, opening + (dt / OPENING) * (scroll > 30 ? 4 : 1));
      rig.update(dt, { ...shot(sections[0]!, clamp(opening * 2.6)), scene: preludeScene }, shot(sections[0]!, 0), clamp((opening - 0.3) / 0.7));
    } else {
      rig.update(dt, shot(here, progress, slip), next ? shot(next, 0) : null, change);
    }
    view.look(clamp((mouse.x / rig.width) * 2 - 1, -1, 1) * (lastMove ? 1 : 0), clamp(1 - (mouse.y / rig.height) * 2, -1, 1) * (lastMove ? 1 : 0));
    view.render(rig);

    active = change > 0.5 && next ? next.id : here.id;
    frame(active, active === here.id ? progress : 0, rig.time);
    for (const section of sections) dress(section, scroll);
    // The bar takes the ink of whichever color is under it.
    const under = sections.findLast(section => section.top - scroll < 26) ?? sections[0]!;
    if (under.id !== barOver) {
      barOver = under.id;
      bar.style.setProperty('--bar-ink', floods[barOver].ink);
      bar.style.setProperty('--bar-page', floods[barOver].page);
      theme?.setAttribute('content', floods[barOver].page);
    }
  }

  /** The parts of the page that move with the scroll: stretching headings and the liquid edge between colors. */
  function dress(section: Section, scroll: number) {
    const from = section.top - scroll;
    if (from > rig.height * 1.2 || from + section.height < 0) return;
    // Words bow out before the wires sweep across them.
    const leave = clamp((screen - (from + section.height)) / screen);
    section.words.style.opacity = leave > 0.25 ? (1 - ramp(0.25, 0.55, leave)).toFixed(3) : '';
    if (section.letters.length) {
      const arrive = clamp((screen * 0.92 - from) / (screen * 0.95));
      if (Math.abs(arrive - section.stretched) > 0.002) {
        section.stretched = arrive;
        section.letters.forEach(({ element, stretch }, j) => {
          const e = smooth(arrive * (1 + LETTER_LAG) - (LETTER_LAG * j) / section.letters.length);
          element.style.fontVariationSettings = `"wdth" ${(50 + e * (stretch - 50)).toFixed(1)}, "wght" ${Math.round(150 + e * 700)}`;
        });
      }
    }
    if (section.lip && from > -20) {
      const wild = 1 + Math.min(1.3, Math.abs(rush) / 1500);
      let d = 'M0 10';
      for (let x = 0; x <= 100; x += 4) {
        const y = 5.1 + (Math.sin(x * 0.075 + rig.time * 1.3) * 1.25 + Math.sin(x * 0.17 - rig.time * 1.9 + section.top) * 0.7) * wild;
        d += `L${x} ${Math.max(0.1, y).toFixed(2)}`;
      }
      section.lip.setAttribute('d', `${d}L100 10Z`);
    }
  }

  const resume = () => {
    if (document.hidden) { cancelAnimationFrame(request); running = false; return; }
    if (!running) { running = true; before = performance.now(); request = requestAnimationFrame(tick); }
  };
  document.addEventListener('visibilitychange', resume, listen);
  const observer = new ResizeObserver(() => measure());
  observer.observe(document.body);
  observer.observe(canvas);
  document.fonts?.ready.then(measure).catch(() => {});

  measure();
  if (opening === 1) rig.pluck(1500);
  document.documentElement.classList.add('ready');
  request = requestAnimationFrame(tick);

  return () => {
    running = false;
    cancelAnimationFrame(request);
    observer.disconnect();
    quit.abort();
    view.dispose();
    document.documentElement.classList.remove('ready');
    bar.style.removeProperty('--bar-ink');
    bar.style.removeProperty('--bar-page');
    for (const section of sections) {
      section.words.style.opacity = '';
      for (const { element } of section.letters) element.style.fontVariationSettings = '';
    }
  };
}
