import type { SceneId } from '../wires/scenes';

/** Each section floods the page with its own color. `ink` is its text; both meet WCAG AA together. */
export interface Flood { page: string; ink: string }

export const floods: Record<SceneId, Flood> = {
  /** Breadboard plastic. */
  top: { page: '#E3E7E8', ink: '#17191C' },
  'world-salon': { page: '#FF4A36', ink: '#1E0503' },
  'bfi-finance': { page: '#00664B', ink: '#FFFFFF' },
  physioactive: { page: '#FFBFDC', ink: '#3A0826' },
  /** The sky darkens as the rocket climbs, down to `space`. */
  'seds-rocketry': { page: '#1D5BEA', ink: '#FFFFFF' },
  slackdb: { page: '#FFC71F', ink: '#1C1300' },
  /** Drift's page follows your focus: see `focus`. */
  drift: { page: '#FF7A59', ink: '#17120F' },
  /** Yellow on black, the pairing low-vision readers often pick. */
  'assistive-wearable': { page: '#000000', ink: '#FFE500' },
  'mri-denoising': { page: '#CDBDFF', ink: '#1C0B45' },
  postman: { page: '#8FDD78', ink: '#0C2A08' },
  techtrek: { page: '#63C7FA', ink: '#06223A' },
  contact: { page: '#E3E7E8', ink: '#17191C' },
};

export const space = '#0A0B3B';
/** Drift's LED strip runs red to amber to green with the score. */
export const focus = { low: '#FF7A59', middle: '#FFB62E', high: '#5FD98A' };

export const floodStyle = (id: SceneId) => `--page:${floods[id].page};--ink:${floods[id].ink}`;
