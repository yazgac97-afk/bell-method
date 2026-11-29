import NOTES from './week2_notes.js';

// Week 2 module — "Reading the scene"
// Same daily rhythm as Week 1 (painting, people, predictions, review); each day adds one new lens.

const week2 = {
  id: 'w2',
  week: 2,
  title: 'Reading the scene',
  subtitle: 'Objects, work, movement and what is hidden',
  days: [
    {
      n: 1,
      painting: { artist: 'Hans Holbein the Younger', title: 'The Ambassadors', year: '1533', museum: 'National Gallery, London', file: 'Hans_Holbein_the_Younger_-_The_Ambassadors_-_Google_Art_Project.jpg', width: 1200 },
      paintingQuestion: 'Before you read the two men, list every object on the two shelves. What could each object say about its owner?',
      title: 'Objects',
      focus: 'Objects',
      assignment:
        'At least 4 of each person’s 10 facts must be about objects they carry or use: phone and case, keys, bag, pen, watch, cup, and how worn each one is. Make one hypothesis per person from objects alone.',
      special: { type: 'focusRule', tag: 'Objects', min: 4 },
    },
    {
      n: 2,
      painting: { artist: 'Johannes Vermeer', title: 'The Milkmaid', year: 'c. 1658', museum: 'Rijksmuseum, Amsterdam', file: 'Johannes_Vermeer_-_Het_melkmeisje_-_Google_Art_Project.jpg', width: 1000 },
      paintingQuestion: 'What exactly is she doing, and what in her arms, sleeves, the table and the wall tells you this is routine work?',
      title: 'Work traces',
      focus: 'Hands',
      assignment:
        'Read work in the body: hands, forearms, posture at rest, wear on sleeves and shoes. At least 3 facts per person on hands or arms, then one hypothesis about what they do all day.',
      special: { type: 'focusRule', tag: 'Hands', min: 3 },
    },
    {
      n: 3,
      painting: { artist: 'Gerard ter Borch', title: 'Gallant Conversation', year: 'c. 1654', museum: 'Rijksmuseum, Amsterdam', file: 'Gerard_ter_Borch_(II)_019.jpg', width: 1000 },
      paintingQuestion: 'You never see her face. What can you still tell about her reaction — and what is impossible to know?',
      title: 'Faces and what is hidden',
      focus: 'Face',
      assignment:
        'At least 4 facts per person about the face: brows, mouth, eye direction, tension, make-up, shaving. For each person also write one thing you could not know from what you saw.',
      special: { type: 'focusRule', tag: 'Face', min: 4 },
    },
    {
      n: 4,
      painting: { artist: 'Gustave Caillebotte', title: 'Paris Street; Rainy Day', year: '1877', museum: 'Art Institute of Chicago', file: 'Gustave_Caillebotte_-_Paris_Street;_Rainy_Day_-_Google_Art_Project.jpg', width: 1200 },
      paintingQuestion: 'Where is each figure going, how fast, and who is walking together? Use feet, umbrellas and spacing.',
      title: 'Movement',
      focus: 'Posture',
      assignment:
        'Watch people in motion: gait, speed, direction, who adjusts their pace to whom, where the feet point. At least 4 posture or movement facts per person.',
      special: { type: 'focusRule', tag: 'Posture', min: 4 },
    },
    {
      n: 5,
      painting: { artist: 'Jan Steen', title: 'The Effects of Intemperance', year: 'c. 1663–65', museum: 'National Gallery, London', file: 'Jan_steen,_effetti_dell\'intemperanza,_1663-65,_01.jpg', width: 1200 },
      paintingQuestion: 'Build a chain: what happened in this house during the last hour? Every link must rest on something you can point to.',
      title: 'Chains of events',
      focus: 'Space',
      assignment:
        'Study one room, desk, kitchen or car you can look at normally. List 15 facts, then build 3 inferences about what happened there recently, each with a probability. Check what you can.',
      special: { type: 'space', facts: 15, inferences: 3 },
    },
    {
      n: 6,
      painting: { artist: 'Édouard Manet', title: 'A Bar at the Folies-Bergère', year: '1882', museum: 'The Courtauld, London', file: 'Edouard_Manet,_A_Bar_at_the_Folies-Bergère.jpg', width: 1200 },
      paintingQuestion: 'Compare the barmaid with her reflection, and the counter with the mirror. List every mismatch you can find.',
      title: 'Mismatches',
      focus: 'Other',
      assignment:
        'Profile one person’s normal behaviour (or update the profile from Week 1). Then watch for mismatches: words against face, face against posture, today against their baseline. A mismatch is a question, not an answer.',
      special: { type: 'baseline' },
    },
    {
      n: 7,
      painting: { artist: 'Diego Velázquez', title: 'Las Meninas', year: '1656', museum: 'Museo del Prado, Madrid', file: 'Las_Meninas,_by_Diego_Velázquez,_from_Prado_in_Google_Earth.jpg', width: 1000 },
      paintingQuestion: 'Follow every gaze. Who is looking at whom, and who is the painter looking at?',
      title: 'Week 2 test & score',
      focus: 'Other',
      assignment:
        'Repeat the 3-minute test on a new photo and compare with your Week 1 baseline. Review your Brier score and hit rate, then write 3 lessons for next week.',
      special: { type: 'test', kind: 'post2', minutes: 3, report: true },
    },
  ],
};

week2.days.forEach((d) => { d.notes = NOTES[d.n]; });

export default week2;
