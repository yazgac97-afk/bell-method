import NOTES from './week1_notes.js';

// Week 1 module — "The Bell Method: Foundations"
// Each future week is a new file in this folder, registered in modules/index.js.

const week1 = {
  id: 'w1',
  week: 1,
  title: 'Foundations',
  subtitle: 'Facts before stories',
  days: [
    {
      n: 1,
      painting: { artist: 'Frederic Leighton', title: 'Mrs. James Guthrie', year: '1864–65', museum: 'Yale Center for British Art, New Haven', file: 'Frederic_Leighton_-_Mrs._James_Guthrie_-_Google_Art_Project.jpg', width: 1000 },
      paintingQuestion: 'Is she putting the flower in the vase or taking it out? How can you tell?',
      title: 'Baseline',
      focus: 'Other',
      assignment:
        'Run the painting drill on Leighton’s Mrs. James Guthrie. Then take the 3-minute pre-test: pick any street photo of a stranger and write every observation you can in 3 minutes. That count is your baseline.',
      special: { type: 'test', kind: 'pre', minutes: 3 },
    },
    {
      n: 2,
      painting: { artist: 'Joseph Wright of Derby', title: 'An Experiment on a Bird in the Air Pump', year: 'c. 1768', museum: 'National Gallery, London', file: 'Joseph_Wright_of_Derby_-_Experiment_with_the_Air_Pump_-_WGA25892.jpg', width: 1200 },
      paintingQuestion: 'Hands focus: list what every hand in the scene is doing.',
      title: 'Hands',
      focus: 'Hands',
      assignment:
        'At least 4 of each person’s 10 facts must be about hands: rings, nails, calluses, ink, scars, watch, how they hold things.',
      special: { type: 'focusRule', tag: 'Hands', min: 4 },
    },
    {
      n: 3,
      painting: { artist: 'William Hogarth', title: 'Marriage A-la-Mode: 2, The Tête à Tête', year: 'c. 1743', museum: 'National Gallery, London', file: 'Marriage_A-la-Mode_2,_The_Tête_à_Tête_-_William_Hogarth.jpg', width: 1400 },
      paintingQuestion: 'Clothes focus: list every garment and its state — worn, new, straightened, out of place.',
      title: 'Clothes & shoes',
      focus: 'Clothes',
      assignment:
        'Read wear patterns, fit, what is new and what is old, quality versus care. Make one hypothesis per person about their daily routine.',
      special: { type: 'focusRule', tag: 'Clothes', min: 4 },
    },
    {
      n: 4,
      painting: { artist: 'Caravaggio', title: 'The Calling of Saint Matthew', year: '1599–1600', museum: 'San Luigi dei Francesi, Rome', file: 'The_Calling_of_Saint_Matthew_by_Carvaggio.jpg', width: 0 },
      paintingQuestion: "Posture focus: describe each person's posture first, then decide who is reacting to whom.",
      title: 'Baselines',
      focus: 'Posture',
      assignment:
        'Pick one person you see often. Record how they normally sit, talk, pace and react. From now on a read only counts as a change from that baseline.',
      special: { type: 'baseline' },
    },
    {
      n: 5,
      painting: { artist: 'Georges de La Tour', title: 'The Cheat with the Ace of Diamonds', year: 'c. 1635', museum: 'Louvre, Paris', file: 'Georges_de_La_Tour_-_Cheater_with_the_Ace_of_Diamonds_-_WGA12334.jpg', width: 1200 },
      paintingQuestion: 'Follow every pair of eyes. Who is looking at whom, and who is looking away?',
      title: 'Speech',
      focus: 'Speech',
      assignment:
        'Note vocabulary, accent, jargon and what people ask about. Make one hypothesis about each person’s job or hometown, then check it by asking naturally.',
      special: { type: 'focusRule', tag: 'Speech', min: 4 },
    },
    {
      n: 6,
      painting: { artist: 'Jan van Eyck', title: 'The Arnolfini Portrait', year: '1434', museum: 'National Gallery, London', file: 'Van_Eyck_-_Arnolfini_Portrait.jpg', width: 1000 },
      paintingQuestion: 'List every object in the room before you say anything about the people.',
      title: 'Spaces',
      focus: 'Space',
      assignment:
        'Study one room, desk, car or bag you have normal access to. List 15 facts, then make 3 inferences about the owner with probabilities. Check what you can.',
      special: { type: 'space', facts: 15, inferences: 3 },
    },
    {
      n: 7,
      painting: { artist: 'William Powell Frith', title: 'The Railway Station', year: '1862', museum: 'Royal Holloway, University of London', file: 'William_Powell_Frith_(1819-1909)_-_The_Railway_Station_-_THC0022_-_Royal_Holloway,_University_of_London.jpg', width: 0 },
      paintingQuestion: 'Pick five people. For each, who are they travelling with, and what tells you?',
      title: 'Post-test & score',
      focus: 'Other',
      assignment:
        'Repeat the 3-minute test on a new photo and compare with Day 1. Review your Brier score and hit rate, then write 3 lessons for Week 2.',
      special: { type: 'test', kind: 'post', minutes: 3, report: true },
    },
  ],
};

week1.days.forEach((d) => { d.notes = NOTES[d.n]; });

export default week1;
