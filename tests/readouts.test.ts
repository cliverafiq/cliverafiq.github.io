import { expect, test } from 'vitest';
import { dayAt, direction } from '../src/lib/readouts';
import { assess } from '../src/lib/risk';
import { measure, statusLine } from '../src/lib/typing';

test('the photo reaches day 14, then keeps going', () => {
  expect([dayAt(0), dayAt(0.3), dayAt(1)]).toEqual([1, 14, 1460]);
  let last = 0;
  for (let p = 0; p <= 1; p += 0.01) { expect(dayAt(p)).toBeGreaterThanOrEqual(last); last = dayAt(p); }
});
test('headings name the nearest compass point', () => {
  expect([0, 44, 90, 181, 270, 359, -90].map(direction)).toEqual(['north', 'northeast', 'east', 'south', 'west', 'north', 'west']);
});
test('risky statements wait for a person and safe ones run', () => {
  expect(assess('SELECT * FROM orders')).toMatchObject({ needsApprover: false, category: 'low' });
  expect(assess('UPDATE orders SET paid = true')).toMatchObject({ needsApprover: true, category: 'critical' });
  expect(assess('UPDATE orders SET paid = true WHERE id = 4').needsApprover).toBe(false);
  expect(assess('SELECT 1; DROP TABLE orders')).toMatchObject({ score: 96, needsApprover: true });
});
test('steady typing scores high, corrections lower it and stopping goes idle', () => {
  const keys = Array.from({ length: 40 }, (_, i) => ({ time: i * 200, backspace: false }));
  const steady = measure(keys, 8000);
  expect(steady.focus).toBeGreaterThan(80);
  const messy = measure(keys.map((k, i) => ({ ...k, backspace: i % 4 === 0 })), 8000);
  expect(messy.focus).toBeLessThan(steady.focus);
  expect(measure(keys, 20_000).idle).toBe(true);
  expect(measure([], 0)).toMatchObject({ idle: true, focus: 0 });
  expect([85, 55, 10].map(statusLine)).toEqual(['On track', 'Drifting...', 'Take a break']);
});
