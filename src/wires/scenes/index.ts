import type { Scene } from '../scene';
import { bellScene } from './bell';
import { brainScene } from './brain';
import { compassScene } from './compass';
import { focusScene } from './focus';
import { helloScene } from './hello';
import { loopScene } from './loop';
import { nameScene } from './name';
import { ringsScene } from './rings';
import { robotScene } from './robot';
import { rocketScene } from './rocket';
import { sortScene } from './sort';
import { streetsScene } from './streets';

/** Drawings by section id. Order on the page comes from src/data/projects.ts. */
export const scenes = {
  top: nameScene,
  'world-salon': bellScene,
  'bfi-finance': loopScene,
  physioactive: sortScene,
  'seds-rocketry': rocketScene,
  slackdb: ringsScene,
  drift: focusScene,
  'assistive-wearable': compassScene,
  'mri-denoising': brainScene,
  postman: streetsScene,
  techtrek: robotScene,
  contact: helloScene,
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof scenes;
