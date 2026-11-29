import NOTES from './week3_notes.js';

// Week 3 module — "People in context"
// Rank, attention, relationships, time and place, mood, status — then the Week 3 test.

const week3 = {
  id: 'w3',
  week: 3,
  title: 'People in context',
  subtitle: 'Rank, attention, relationships and status',
  days: [
    {
      n: 1,
      painting: { artist: 'Rembrandt van Rijn', title: 'The Night Watch', year: '1642', museum: 'Rijksmuseum, Amsterdam', file: 'The_Nightwatch_by_Rembrandt_-_Rijksmuseum.jpg', width: 1400 },
      paintingQuestion: 'Who is in charge, who takes orders, and who does not seem to belong? Point to clothes, position and light.',
      title: 'Rank and roles',
      focus: 'Clothes',
      assignment:
        'In every group you watch today, decide who leads and who follows. At least 4 facts per person about clothes, uniform or badges, then one hypothesis about their role, checked by behaviour, not by clothes alone.',
      special: { type: 'focusRule', tag: 'Clothes', min: 4 },
    },
    {
      n: 2,
      painting: { artist: 'Rembrandt van Rijn', title: 'The Anatomy Lesson of Dr Nicolaes Tulp', year: '1632', museum: 'Mauritshuis, The Hague', file: 'Rembrandt_-_The_Anatomy_Lesson_of_Dr_Nicolaes_Tulp.jpg', width: 1200 },
      paintingQuestion: 'Where is each man looking? Sort them: the body, the book, the doctor — or us.',
      title: 'Attention',
      focus: 'Face',
      assignment:
        'Track attention: where eyes go, how long they stay, who checks whom before speaking. At least 4 facts per person about the face and eyes, and note who is really listening.',
      special: { type: 'focusRule', tag: 'Face', min: 4 },
    },
    {
      n: 3,
      painting: { artist: 'Pierre-Auguste Renoir', title: 'Luncheon of the Boating Party', year: '1880–81', museum: 'The Phillips Collection, Washington', file: 'Pierre-Auguste_Renoir_-_Luncheon_of_the_Boating_Party_-_Google_Art_Project.jpg', width: 1200 },
      paintingQuestion: 'Who knows whom, and how well? Use leaning, distance, touch and eye contact.',
      title: 'Relationships',
      focus: 'Posture',
      assignment:
        'Watch pairs and small groups: distance, mirroring, touch, who turns towards whom. At least 4 posture facts per person, then guess the relationship (strangers, colleagues, friends, couple) with a probability.',
      special: { type: 'focusRule', tag: 'Posture', min: 4 },
    },
    {
      n: 4,
      painting: { artist: 'Pieter Bruegel the Elder', title: 'Hunters in the Snow (Winter)', year: '1565', museum: 'Kunsthistorisches Museum, Vienna', file: 'Pieter_Bruegel_the_Elder_-_Hunters_in_the_Snow_(Winter)_-_Google_Art_Project.jpg', width: 1200 },
      paintingQuestion: 'What season and time of day is it, and how did the hunt go? List the evidence before you answer.',
      title: 'Time and place',
      focus: 'Space',
      assignment:
        'Pick one place you pass through (a café, a station, an office). List 15 facts, then infer 3 things about its rhythm — busy hours, regulars, recent events — each with a probability. Check what you can.',
      special: { type: 'space', facts: 15, inferences: 3 },
    },
    {
      n: 5,
      painting: { artist: 'Edgar Degas', title: 'In a Café (The Absinthe Drinker)', year: '1875–76', museum: 'Musée d’Orsay, Paris', file: 'Edgar_Degas_-_In_a_Café_-_Google_Art_Project.jpg', width: 900 },
      paintingQuestion: 'Describe only what the two bodies do. Then decide: are they together? What is the evidence either way?',
      title: 'Mood versus story',
      focus: 'Other',
      assignment:
        'Profile one person’s normal mood and energy. Today, write the mood you see as facts first (posture, pace, voice, face) and only then name it. Keep the label separate from the evidence.',
      special: { type: 'baseline' },
    },
    {
      n: 6,
      painting: { artist: 'Georges Seurat', title: 'A Sunday on La Grande Jatte — 1884', year: '1884–86', museum: 'Art Institute of Chicago', file: 'A_Sunday_on_La_Grande_Jatte,_Georges_Seurat,_1884.jpg', width: 1200 },
      paintingQuestion: 'Group the people by class or role using clothes and accessories. Which of those clues could be misleading?',
      title: 'Status signals',
      focus: 'Objects',
      assignment:
        'Read status from objects and accessories: shoes, bag, watch, phone, how new or cared-for they are. At least 4 object facts per person — and write one way each signal could mislead you.',
      special: { type: 'focusRule', tag: 'Objects', min: 4 },
    },
    {
      n: 7,
      painting: { artist: 'William Powell Frith', title: 'The Derby Day', year: '1856–58', museum: 'Tate Britain, London', file: 'William_Powell_Frith_-_The_Derby_Day_-_Google_Art_Project.jpg', width: 1600 },
      paintingQuestion: 'Find the swindle, the victim and the onlookers. Then pick three people and say who each one came with.',
      title: 'Week 3 test & score',
      focus: 'Other',
      assignment:
        'Repeat the 3-minute test on a new photo and compare with your Week 1 baseline. Review your Brier score and hit rate, then write 3 lessons for your next cycle.',
      special: { type: 'test', kind: 'post3', minutes: 3, report: true },
    },
  ],
};

week3.days.forEach((d) => { d.notes = NOTES[d.n]; });

export default week3;
