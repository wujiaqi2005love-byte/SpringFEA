import { MaterialProps } from './types';

export const MATERIALS: MaterialProps[] = [
  { name: 'Music Wire (ASTM A228)', S_ut: 2200, G: 79000, E: 206000 },
  { name: 'Oil Tempered (ASTM A229)', S_ut: 1800, G: 77200, E: 205000 },
  { name: 'Stainless Steel (302)', S_ut: 1300, G: 69000, E: 193000 },
  { name: 'Custom Alloy', S_ut: 1000, G: 79000, E: 206000 },
];

export const DEFAULT_DESIGN = {
  d: 6.0,
  D: 65.0,
  N: 10,
  pitch: 12.0,
};