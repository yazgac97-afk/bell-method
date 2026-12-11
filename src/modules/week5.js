import NOTES from './week5_notes.js';

// Week 5 module — "Deceit and persuasion" (11.3). Museum notes: week5_notes.js.

const week5 = {
  id: "w5",
  week: 5,
  title: "Deceit and persuasion",
  subtitle: "Cheats, sellers, matchmakers and the people they work on",
  days: [
    {
      n: 1,
      painting: { artist: "Caravaggio", title: "The Cardsharps", year: "c. 1596–97", museum: "Kimbell Art Museum, Fort Worth", file: "The_Cardsharps.jpg", width: 0 },
      paintingQuestion: "Who is the mark, who are the cheats, and how are they talking to each other without words? Look at hands first.",
      title: "Signals between partners",
      focus: "Hands",
      assignment:
        "Watch any pair working together (sellers, waiters, a couple hosting). At least 4 hand facts per person, and look for one signal that passes between them without words.",
      special: {"type": "focusRule", "tag": "Hands", "min": 4},
    },
    {
      n: 2,
      painting: { artist: "Caravaggio", title: "The Fortune Teller", year: "c. 1595", museum: "Louvre, Paris", file: "La_Diseuse_de_bonne_aventure,_Caravaggio_(Louvre_INV_55)_02.jpg", width: 1400 },
      paintingQuestion: "Where are the two pairs of eyes, and where are the hands? Which channel is the young man watching — and which one matters?",
      title: "Eyes hold, hands take",
      focus: "Face",
      assignment:
        "Watch people who must hold attention while their hands work: cashiers, street performers, salespeople. At least 4 face facts per person, and note what the hands do while the eyes hold you.",
      special: {"type": "focusRule", "tag": "Face", "min": 4},
    },
    {
      n: 3,
      painting: { artist: "Gerrit Dou", title: "The Quack", year: "1652", museum: "Museum Boijmans Van Beuningen, Rotterdam", file: "Gerard_Dou_-_The_Quack_-_Google_Art_Project.jpg", width: 1000 },
      paintingQuestion: "Who is selling, who is buying, and who is not paying attention at all? Find the painter himself.",
      title: "The sales pitch",
      focus: "Speech",
      assignment:
        "Listen to someone selling or persuading today (a shop, a video, a meeting). At least 4 speech facts per person — claims, promises, repetition, pace — and note what the audience does while they speak.",
      special: {"type": "focusRule", "tag": "Speech", "min": 4},
    },
    {
      n: 4,
      painting: { artist: "Follower of Hieronymus Bosch", title: "The Conjurer", year: "16th century (date debated)", museum: "Musée Ducastel-Vera, Saint-Germain-en-Laye", file: "Hieronymus_Bosch_051.jpg", width: 1200 },
      paintingQuestion: "Follow every pair of eyes. Who is watching the trick, who is watching something else — and who is working the crowd?",
      title: "Misdirection",
      focus: "Posture",
      assignment:
        "Find a place where something draws a crowd’s attention (a screen, a performer, an argument). At least 4 posture facts per person, and spot who is not facing the attraction — and why.",
      special: {"type": "focusRule", "tag": "Posture", "min": 4},
    },
    {
      n: 5,
      painting: { artist: "William Hogarth", title: "Marriage A-la-Mode: 1, The Marriage Settlement", year: "c. 1743", museum: "National Gallery, London", file: "Marriage_A-la-Mode_1,_The_Marriage_Settlement_-_William_Hogarth.jpg", width: 1400 },
      paintingQuestion: "Two families are doing a deal. Who wants what? Read their clothes, then where the bride and groom are looking.",
      title: "What each side wants",
      focus: "Clothes",
      assignment:
        "Watch a negotiation or a transaction (a shop, a meeting, a market). At least 4 clothing facts per person, then write what each side wants and what they are offering — with the evidence.",
      special: {"type": "focusRule", "tag": "Clothes", "min": 4},
    },
    {
      n: 6,
      painting: { artist: "Pavel Fedotov", title: "The Major Makes a Proposal", year: "c. 1851 (author’s version of the 1848 original)", museum: "State Russian Museum, St Petersburg", file: "Pavel_Fedotov_-_The_Major_Makes_a_Proposal_(Inspecting_a_Bride_in_a_Merchant's_House)_-_Google_Art_Project.jpg", width: 1200 },
      paintingQuestion: "Someone is about to walk in. Who knows, who is panicking and who is pretending? Read each person against how they would normally behave at home.",
      title: "Behaviour under a visit",
      focus: "Other",
      assignment:
        "Profile one person’s normal behaviour at home or at work. Then watch them when someone important arrives — what changes first? List the changes as facts before you name the feeling.",
      special: {"type": "baseline"},
    },
    {
      n: 7,
      painting: { artist: "Ilya Repin", title: "They Did Not Expect Him", year: "1884–88", museum: "Tretyakov Gallery, Moscow", file: "Ilya_Repin_Unexpected_visitors.jpg", width: 1200 },
      paintingQuestion: "A man has just come in. Read every face and body in the room: who recognises him, who does not, who is afraid? Then guess where he has been.",
      title: "Week 5 test & score",
      focus: "Other",
      assignment:
        "Repeat the 3-minute test on a new photo and compare with your earlier tests. Review your Brier score and hit rate, then write 3 lessons about deceit and persuasion.",
      special: {"type": "test", "kind": "post5", "minutes": 3, "report": true},
    },
  ],
};

week5.days.forEach((d) => { d.notes = NOTES[d.n]; });

export default week5;
