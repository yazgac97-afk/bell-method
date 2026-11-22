import week1 from './week1.js';

// Add next week's module here: import week2 from './week2.js'; then append it.
export const MODULES = [week1];

export const TAGS = ['Hands', 'Clothes', 'Posture', 'Speech', 'Face', 'Space', 'Other'];

export const CORE = [
  { key: 'painting', label: 'Painting drill', mins: 15, route: 'painting', icon: 'frame' },
  { key: 'people', label: 'People log', mins: 10, route: 'people', icon: 'person' },
  { key: 'predict', label: 'Predictions', mins: 5, route: 'predict', icon: 'target' },
  { key: 'review', label: 'Evening review', mins: 10, route: 'review', icon: 'moon' },
];

export function getModule(week) {
  return MODULES.find((m) => m.week === week) || null;
}
