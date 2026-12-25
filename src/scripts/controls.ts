import { focus, floods, space } from '../styles/tokens';
import { dayAt, direction } from '../lib/readouts';
import { assess } from '../lib/risk';
import { type Key, measure, statusLine } from '../lib/typing';
import { clamp } from '../wires/geometry';
import { mix } from '../wires/scene';
import { ring } from '../wires/scenes/bell';
import { errorAt } from '../wires/scenes/brain';
import { headingDegrees, hush, speak } from '../wires/scenes/compass';
import { focusScore, setFocus } from '../wires/scenes/focus';
import type { SceneId } from '../wires/scenes';
import { setRisk } from '../wires/scenes/rings';
import { greet } from '../wires/scenes/robot';
import { altitudeAt, flightTime, phaseAt } from '../wires/scenes/rocket';
import { hasStarted, saved, solve } from '../wires/scenes/streets';

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const section = (id: SceneId) => document.getElementById(id);

function write(element: Element | null, text: string): void {
  if (element && element.textContent !== text) element.textContent = text;
}

const readouts = {
  day: find('[data-read="day"]'),
  altitude: find('[data-read="altitude"]'),
  phase: find('[data-read="phase"]'),
  error: find('[data-read="error"]'),
  saved: find('[data-read="saved"]'),
  focus: find('[data-read="focus"]'),
  status: find('[data-read="status"]'),
};

// ---- Drift ----------------------------------------------------------------------------------
const keys: Key[] = [];
let typed = false;
const field = find<HTMLInputElement>('#drift-type');
field?.addEventListener('keydown', event => { if (event.key === 'Backspace') keys.push({ time: performance.now(), backspace: true }); });
field?.addEventListener('input', event => {
  typed = true;
  // Phones don't report which key was pressed, but they do report what it did.
  const kind = (event as InputEvent).inputType ?? '';
  if (!kind.startsWith('delete')) keys.push({ time: performance.now(), backspace: false });
  if (!document.documentElement.classList.contains('live')) drift();
});

function drift(): void {
  const typing = measure(keys, performance.now());
  const target = !typed ? 34 : typing.idle ? 12 : typing.focus;
  setFocus(target);
  const live = document.documentElement.classList.contains('live');
  const score = live ? focusScore() : target;
  write(readouts.focus, `${Math.round(score)}%`);
  write(readouts.status, statusLine(Math.round(score)));
  const color = score < 50 ? mix(focus.low, focus.middle, clamp((score - 20) / 30)) : mix(focus.middle, focus.high, clamp((score - 50) / 28));
  section('drift')?.style.setProperty('--page', color);
}

// ---- SlackDB --------------------------------------------------------------------------------
const verdict = find('[data-read="risk"]');
const approve = find<HTMLButtonElement>('[data-do="approve"]');
const statements = [...document.querySelectorAll<HTMLButtonElement>('[data-sql]')];
function judge(button: HTMLButtonElement): void {
  const risk = assess(button.dataset.sql!);
  for (const other of statements) other.setAttribute('aria-pressed', String(other === button));
  setRisk(risk.score);
  write(verdict, risk.needsApprover
    ? `Risk ${risk.score}. It ${risk.reason}, so it waits for a person.`
    : `Risk ${risk.score}. It ${risk.reason}, so it runs.`);
  if (approve) approve.hidden = !risk.needsApprover;
}
for (const button of statements) button.addEventListener('click', () => judge(button));
approve?.addEventListener('click', () => {
  setRisk(4);
  write(verdict, 'You approved it, so it runs.');
  approve.hidden = true;
  statements.find(button => button.getAttribute('aria-pressed') === 'true')?.focus();
});

// ---- The wearable ---------------------------------------------------------------------------
const modes = ['Time', 'Compass'] as const;
let mode = 0;
const spoken = find('[data-read="spoken"]');

function say(text: string): void {
  write(spoken, text);
  speak(0.5 + text.length * 0.065);
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = 'en-US';
  voice.onend = hush;
  window.speechSynthesis.speak(voice);
}
find('[data-do="cycle"]')?.addEventListener('click', () => { mode = (mode + 1) % modes.length; say(modes[mode]!); });
find('[data-do="info"]')?.addEventListener('click', () => {
  say(modes[mode] === 'Time'
    ? `The current time is ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    : `You are facing ${direction(headingDegrees())}`);
});

// ---- One-tap scenes -------------------------------------------------------------------------
find('[data-do="ring"]')?.addEventListener('click', ring);
find('[data-do="solve"]')?.addEventListener('click', solve);
find('[data-do="greet"]')?.addEventListener('click', greet);

/** A tap on the drawing itself. */
export function tap(id: SceneId): void {
  if (id === 'world-salon') ring();
  if (id === 'techtrek') greet();
}

/** Keeps the words and colors of the scene on screen in step with its wires. */
export function frame(id: SceneId, progress: number, _time: number): void {
  document.documentElement.dataset.on = id;
  switch (id) {
    case 'bfi-finance': {
      const day = dayAt(progress);
      write(readouts.day, day <= 14 ? `Day ${day}` : `Day ${day.toLocaleString('en-US')},\nstill there`);
      break;
    }
    case 'seds-rocketry': {
      const altitude = Math.max(0, altitudeAt(flightTime(progress)));
      write(readouts.altitude, `${Math.round(altitude).toLocaleString('en-US')} m`);
      write(readouts.phase, phaseAt(progress));
      section(id)?.style.setProperty('--page', mix(floods[id].page, space, altitude / 1708));
      break;
    }
    case 'drift': drift(); break;
    case 'mri-denoising': write(readouts.error, String(Math.round(errorAt(progress)))); break;
    case 'postman':
      if (!hasStarted()) solve();
      write(readouts.saved, `${saved()}%`);
      break;
    default:
  }
}
