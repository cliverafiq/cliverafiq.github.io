import type { SceneId } from '../wires/scenes';

export interface Link {
  label: 'Code' | 'Demo';
  href: string;
}

export interface Project {
  /** Also the section's anchor and the name of its wire drawing. */
  slug: Exclude<SceneId, 'top' | 'contact'>;
  name: string;
  /** Role and place, or what it was built for. */
  role: string;
  dates: string;
  text: string;
  tech: string[];
  award?: string;
  links: Link[];
}

export interface Profile {
  name: string;
  line: string;
  next: string;
  email: string;
  linkedin: string;
  github: string;
  resumePath: string;
}
