export type Footnote = {
  ref: string;
  text: string;
};

export type Pericope = {
  verse: number;
  title: string;
};

export const FOOTNOTES: Footnote[] = [];

export const PERICOPES: Record<string, Pericope[]> = {
  "gen.1": [
    { verse: 1, title: "God creates the heavens and the earth" },
    { verse: 3, title: "Six days of ordering" },
  ],
  "gen.3": [{ verse: 1, title: "The fall and the promise" }],
  "gen.12": [{ verse: 1, title: "The call of Abram" }],
  "gen.22": [{ verse: 1, title: "Abraham offers Isaac" }],
  "exo.3": [{ verse: 1, title: "The name at the burning bush" }],
  "exo.12": [{ verse: 1, title: "The Passover" }],
  "exo.20": [{ verse: 1, title: "The ten words" }],
  "psa.1": [{ verse: 1, title: "The two ways" }],
  "psa.22": [{ verse: 1, title: "The cry and the congregation" }],
  "psa.23": [{ verse: 1, title: "The shepherd’s psalm" }],
  "psa.51": [{ verse: 1, title: "A prayer after David’s sin" }],
  "isa.53": [{ verse: 1, title: "The servant who bears iniquity" }],
  "mat.5": [
    { verse: 1, title: "The beatitudes" },
    { verse: 13, title: "Salt and light" },
    { verse: 17, title: "The law fulfilled" },
  ],
  "mat.6": [
    { verse: 1, title: "Secret righteousness" },
    { verse: 9, title: "The Lord’s prayer" },
  ],
  "jhn.1": [
    { verse: 1, title: "The Word" },
    { verse: 6, title: "John’s witness" },
    { verse: 14, title: "The Word became flesh" },
    { verse: 19, title: "The testimony of John" },
    { verse: 35, title: "The first disciples" },
  ],
  "jhn.2": [{ verse: 1, title: "Water becomes wine" }, { verse: 13, title: "The temple cleansed" }],
  "jhn.3": [
    { verse: 1, title: "You must be born from above" },
    { verse: 22, title: "John decreases" },
  ],
  "jhn.4": [{ verse: 1, title: "The woman at the well" }],
  "jhn.6": [{ verse: 1, title: "Bread in the wilderness" }],
  "jhn.10": [{ verse: 1, title: "The good shepherd" }],
  "jhn.11": [{ verse: 1, title: "Lazarus raised" }],
  "jhn.13": [{ verse: 1, title: "Love to the end" }],
  "jhn.14": [{ verse: 1, title: "The way, the truth, and the life" }],
  "jhn.17": [{ verse: 1, title: "The prayer of the Son" }],
  "jhn.19": [{ verse: 17, title: "The crucifixion" }],
  "jhn.20": [{ verse: 1, title: "The empty tomb" }, { verse: 24, title: "Thomas" }],
  "rom.1": [{ verse: 1, title: "The gospel Paul was set apart for" }, { verse: 18, title: "The wrath of God" }],
  "rom.3": [{ verse: 21, title: "The righteousness of God" }],
  "rom.5": [{ verse: 1, title: "Peace with God" }, { verse: 12, title: "Adam and Christ" }],
  "rom.8": [
    { verse: 1, title: "No condemnation" },
    { verse: 18, title: "The groaning of creation" },
    { verse: 28, title: "Called according to purpose" },
    { verse: 31, title: "If God is for us" },
  ],
  "1co.13": [{ verse: 1, title: "The more excellent way" }],
  "eph.2": [{ verse: 1, title: "Alive together with Christ" }, { verse: 11, title: "One new people" }],
  "heb.11": [{ verse: 1, title: "Faith’s cloud of witnesses" }],
  "rev.21": [{ verse: 1, title: "A new heaven and a new earth" }],
};

const footnoteMap = new Map(FOOTNOTES.map((note) => [note.ref, note]));

export function footnoteFor(bookId: string, chapter: number, verse: number): Footnote | undefined {
  return footnoteMap.get(`${bookId}.${chapter}.${verse}`);
}

export function pericopesFor(bookId: string, chapter: number): Pericope[] {
  return PERICOPES[`${bookId}.${chapter}`] ?? [];
}
