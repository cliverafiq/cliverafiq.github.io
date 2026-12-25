import type { Project } from './types';

/**
 * How far each heading stretches. Anybody's letters go from 50 to 150 percent wide, so every heading can
 * fill the window: as one line on wide screens, or one word to a line on phones. Each pair is
 * [stretch in percent, resulting width in ems at weight 850], measured in Chromium.
 */
export interface Fit { line: [stretch: number, ems: number]; words: number[] }

export const headings: Record<Project['slug'], Fit> = {
  'world-salon': { line: [112.2, 7.6], words: [119.1, 132.6] },
  'bfi-finance': { line: [124.4, 7.6], words: [150, 96.7] },
  physioactive: { line: [104.2, 7.6], words: [56.1] },
  'seds-rocketry': { line: [93, 7.6], words: [148.6, 77.7] },
  slackdb: { line: [150, 6.63], words: [92.9] },
  drift: { line: [150, 4.14], words: [148.8] },
  'assistive-wearable': { line: [69.2, 7.6], words: [77.5, 74.7] },
  'mri-denoising': { line: [99.3, 7.6], words: [150, 75.8] },
  postman: { line: [76.7, 7.6], words: [95.7, 75.3] },
  techtrek: { line: [69.7, 7.6], words: [77, 75.6] },
};
