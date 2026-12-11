import NOTES from './week4_notes.js';

// Week 4 module — "Reading a room" (11.3). Museum notes: week4_notes.js.

const week4 = {
  id: "w4",
  week: 4,
  title: "Reading a room",
  subtitle: "Objects, thresholds, letters and households",
  days: [
    {
      n: 1,
      painting: { artist: "Johannes Vermeer", title: "Woman Holding a Balance", year: "c. 1664", museum: "National Gallery of Art, Washington", file: "Johannes_Vermeer_-_Woman_Holding_a_Balance_-_Google_Art_Project.jpg", width: 1000 },
      paintingQuestion: "List every object on the table and the walls before you say anything about her. Is the balance actually weighing something?",
      title: "Objects first",
      focus: "Objects",
      assignment:
        "Pick one room you use every day (desk, kitchen, office). List 10 objects and how worn, tidy or new each one is, then write one hypothesis about the owner that only the objects support. At least 4 object facts per person you log.",
      special: {"type": "focusRule", "tag": "Objects", "min": 4},
    },
    {
      n: 2,
      painting: { artist: "Pieter de Hooch", title: "The Courtyard of a House in Delft", year: "1658", museum: "National Gallery, London", file: "Pieter_de_Hooch_-_The_Courtyard_of_a_House_in_Delft.jpg", width: 1000 },
      paintingQuestion: "Read the place before the people: what is swept, what is broken, what has been mended? How many ways in and out are there?",
      title: "Thresholds and passages",
      focus: "Space",
      assignment:
        "Pick a doorway, gate or entrance you pass today. List 15 facts about it (wear, signs, repairs, who uses it), then infer 3 things about its traffic or its owners, each with a probability. Check what you can.",
      special: {"type": "space", "facts": 15, "inferences": 3},
    },
    {
      n: 3,
      painting: { artist: "Johannes Vermeer", title: "The Art of Painting", year: "c. 1666–68", museum: "Kunsthistorisches Museum, Vienna", file: "Jan_Vermeer_-_The_Art_of_Painting_-_Google_Art_Project.jpg", width: 1000 },
      paintingQuestion: "What is the model dressed as, and what does each thing she holds tell you? Is the painter’s costume from his own time?",
      title: "Costume and props",
      focus: "Clothes",
      assignment:
        "Today, look for people dressed for a role — uniforms, work clothes, a costume for an occasion. At least 4 clothing facts per person, then separate what the outfit claims from what their behaviour shows.",
      special: {"type": "focusRule", "tag": "Clothes", "min": 4},
    },
    {
      n: 4,
      painting: { artist: "Jan Steen", title: "The Merry Family", year: "1668", museum: "Rijksmuseum, Amsterdam", file: "Jan_Havicksz._Steen_-_Het_vrolijke_huisgezin_-_Google_Art_Project.jpg", width: 1200 },
      paintingQuestion: "Count the generations. What is each person holding, and which children copy which adults?",
      title: "Hands and habits",
      focus: "Hands",
      assignment:
        "Watch a family, team or group that spends time together. At least 4 hand facts per person (what they hold, fidget with, reach for), and note one habit that passes from one person to another.",
      special: {"type": "focusRule", "tag": "Hands", "min": 4},
    },
    {
      n: 5,
      painting: { artist: "Gabriel Metsu", title: "Woman Reading a Letter", year: "c. 1664–66", museum: "National Gallery of Ireland, Dublin", file: "Metsu_lady_reading_a_letter_(1665).jpg", width: 0 },
      paintingQuestion: "Who is allowed to read the letter, and how do you know? Follow the angle of the page, the maid’s back and the curtain.",
      title: "Secrets and angles",
      focus: "Posture",
      assignment:
        "Watch how people handle something private in public: a phone screen, a letter, a wallet, a conversation. At least 4 posture facts per person — angle, shielding, turning away — and guess who they are hiding it from.",
      special: {"type": "focusRule", "tag": "Posture", "min": 4},
    },
    {
      n: 6,
      painting: { artist: "Johannes Vermeer", title: "The Love Letter", year: "c. 1669–70", museum: "Rijksmuseum, Amsterdam", file: "Johannes_Vermeer_-_'De_liefdesbrief'_-_Google_Art_Project.jpg", width: 1000 },
      paintingQuestion: "Where are you standing as a viewer? Read the two women’s faces, then the floor: what was interrupted?",
      title: "Faces at the moment of news",
      focus: "Face",
      assignment:
        "Catch faces at the moment people get news: a message, a call, a result. At least 4 face facts per person in the first seconds, then compare with what they say afterwards.",
      special: {"type": "focusRule", "tag": "Face", "min": 4},
    },
    {
      n: 7,
      painting: { artist: "Pieter Bruegel the Elder", title: "Peasant Wedding", year: "c. 1568", museum: "Kunsthistorisches Museum, Vienna", file: "Pieter_Bruegel_the_Elder_-_Peasant_Wedding_-_Google_Art_Project.jpg", width: 1400 },
      paintingQuestion: "Find the bride. Then decide who is serving, who is a guest and who is in charge — and say what each answer rests on.",
      title: "Week 4 test & score",
      focus: "Other",
      assignment:
        "Repeat the 3-minute test on a new photo of a crowded room and compare with your earlier tests. Review your Brier score and hit rate, then write 3 lessons for next week.",
      special: {"type": "test", "kind": "post4", "minutes": 3, "report": true},
    },
  ],
};

week4.days.forEach((d) => { d.notes = NOTES[d.n]; });

export default week4;
