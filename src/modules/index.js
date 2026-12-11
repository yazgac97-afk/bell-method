import week1 from './week1.js';
import week2 from './week2.js';
import week3 from './week3.js';
import week4 from './week4.js';
import week5 from './week5.js';

// Add the next week's module here (import it, then append it).
export const MODULES = [week1, week2, week3, week4, week5];

export const TAGS = ['Hands', 'Clothes', 'Posture', 'Speech', 'Face', 'Objects', 'Space', 'Other'];

// Display label for a tag (stored keys never change). 'Space' means a room or place, not the key.
export const tagLabel = (t) => (t === 'Space' ? 'Surroundings' : t);

export const CORE = [
  { key: 'painting', label: 'Painting drill', mins: 15, route: 'painting', icon: 'frame' },
  { key: 'people', label: 'People log', mins: 10, route: 'people', icon: 'person' },
  { key: 'predict', label: 'Predictions', mins: 5, route: 'predict', icon: 'target' },
  { key: 'review', label: 'Evening review', mins: 10, route: 'review', icon: 'moon' },
];

export function getModule(week) {
  return MODULES.find((m) => m.week === week) || null;
}
