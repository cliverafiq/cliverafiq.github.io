import { expect, test } from 'vitest';
import { contrastRatio } from '../src/lib/contrast';
import { floods, focus, space } from '../src/styles/tokens';
import { mix } from '../src/wires/scene';

test('matches WCAG reference values', () => {
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
});
test('every section’s ink meets AA on its color', () => {
  for (const [id, { page, ink }] of Object.entries(floods)) expect(contrastRatio(ink, page), id).toBeGreaterThanOrEqual(4.5);
});
test('ink still meets AA while the sky darkens and while focus changes the page', () => {
  for (let t = 0; t <= 1; t += 0.1) {
    expect(contrastRatio(floods['seds-rocketry'].ink, mix(floods['seds-rocketry'].page, space, t))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(floods.drift.ink, mix(focus.low, focus.middle, t))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(floods.drift.ink, mix(focus.middle, focus.high, t))).toBeGreaterThanOrEqual(4.5);
  }
});
