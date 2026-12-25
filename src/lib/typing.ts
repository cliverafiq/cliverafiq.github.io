/**
 * The typing half of Drift's focus score, from useTypingTelemetry.js and useScoreFusion.js in
 * cliverafiq/Drift. Two changes for a short visit: speed is measured over the time since the first
 * key instead of a full 30 seconds, and with no camera here, the two typing signals split the score.
 */
export interface Key { time: number; backspace: boolean }
export interface Typing { wpm: number; backspaceRate: number; idle: boolean; focus: number }

const WINDOW_MS = 30_000;
const IDLE_MS = 8_000;
const MIN_SPAN_MS = 4_000;
const BASELINE_WPM = 50;

export function measure(keys: Key[], now: number): Typing {
  const recent = keys.filter(k => now - k.time < WINDOW_MS);
  if (!recent.length) return { wpm: 0, backspaceRate: 0, idle: true, focus: 0 };
  const span = Math.min(WINDOW_MS, Math.max(MIN_SPAN_MS, now - recent[0]!.time));
  const wpm = Math.min(140, Math.round(recent.length / 5 / (span / 60_000)));
  const backspaceRate = recent.filter(k => k.backspace).length / recent.length;
  const speed = Math.min(100, (wpm / BASELINE_WPM) * 100);
  const consistency = Math.max(0, 100 - backspaceRate * 500);
  return {
    wpm, backspaceRate,
    idle: now - recent[recent.length - 1]!.time > IDLE_MS,
    focus: Math.round(speed * 0.5 + consistency * 0.5),
  };
}

/** The status line the pod's firmware prints under the score. */
export function statusLine(score: number): string {
  return score >= 70 ? 'On track' : score >= 40 ? 'Drifting...' : 'Take a break';
}
