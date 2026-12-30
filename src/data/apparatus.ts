export type Footnote = {
  ref: string;
  text: string;
};

export type Pericope = {
  verse: number;
  title: string;
};

export const FOOTNOTES: Footnote[] = [
  {
    ref: "gen.1.1",
    text: "\u201cIn the beginning\u201d (Hebrew bereshit) opens the canon with time itself as created, not as a stage God happens to enter. The verse does not argue for God\u2019s existence. It assumes him and names him as Maker.",
  },
  {
    ref: "jhn.1.1",
    text: "\u201cThe Word\u201d (Greek logos) is with God and is God before anything is made. The verse does not say the Word began. It says the Word was. John is tying the beginning of Genesis to the Son.",
  },
  {
    ref: "jhn.1.14",
    text: "\u201cDwelt among us\u201d translates a verb that means to pitch a tent. It echoes the tabernacle, where the glory of the Lord rested with Israel. The eternal Word takes on flesh. He does not merely appear to be human.",
  },
  {
    ref: "jhn.3.16",
    text: "\u201cOnly begotten\u201d (monogen\u0113s) means unique, the only one of the Father\u2019s kind, not a created being. The verse is both promise and warning: the alternative to trusting the Son is to perish.",
  },
  {
    ref: "gen.1.2",
    text: "\u201cThe Spirit of God\u201d is ruach, a word that can mean wind, breath, or spirit. Here the participle \u201chovering\u201d pictures attentive presence over the unformed deep, not a mere breeze.",
  },
  {
    ref: "psa.22.16",
    text: "The Hebrew of \u201cthey pierced my hands and my feet\u201d is difficult, and some manuscripts read a verb closer to \u201clike a lion.\u201d The ancient Greek tradition, and the New Testament\u2019s use of this psalm, supports the pierced reading that the church has long heard as pointing to the cross.",
  },
  {
    ref: "isa.7.14",
    text: "The Hebrew almah means a young woman, often of marriageable age. Matthew 1:23 reads the verse through the Greek parthenos, \u201cvirgin,\u201d and applies it to Mary\u2019s conception. The sign in Isaiah\u2019s own day and the later fulfillment are meant to be held together, not flattened.",
  },
  {
    ref: "mat.6.13",
    text: "The familiar doxology \u201cFor thine is the kingdom\u2026\u201d is absent from the earliest manuscripts of the Lord\u2019s Prayer. It is a fitting liturgical ending, already known in Jewish prayer, and many churches still pray it. It should not be treated as part of the oldest text of Matthew.",
  },
  {
    ref: "mrk.16.9",
    text: "Mark 16:9\u201320 is missing from important early manuscripts, and the transition from verse 8 is abrupt. Some copies end at 16:8; a shorter ending also exists. The longer ending is ancient and widely used, but it is a textual question, not a settled original line.",
  },
  {
    ref: "luk.22.43",
    text: "Verses 43\u201344, the angel and the sweat like blood, are missing in a number of early witnesses and present in others. They are old, vivid, and pastorally beloved. Students should know the manuscript split rather than pretend it is not there.",
  },
  {
    ref: "jhn.5.4",
    text: "The sentence about an angel stirring the pool is not in the earliest manuscripts of John. It explains a popular belief about Bethesda. Modern editions usually omit it or mark it as a later gloss.",
  },
  {
    ref: "jhn.7.53",
    text: "John 7:53\u20138:11, the woman taken in adultery, is absent from the earliest Greek copies and floats to other places in a few manuscripts (after Luke 21, or after John 7:36 or 21:25). The story is early and widely received. It is best read as a beloved episode with an unsettled place in John\u2019s original text.",
  },
  {
    ref: "act.8.37",
    text: "The Ethiopian\u2019s confession \u201cI believe that Jesus Christ is the Son of God\u201d is not in the earliest manuscripts of Acts. It is a later, orthodox addition that fits the baptismal question the church soon asked. The narrative still reads clearly without it.",
  },
  {
    ref: "rom.8.1",
    text: "The King James adds \u201cwho walk not after the flesh, but after the Spirit.\u201d Those words are strongly supported at the end of verse 4, and a number of later manuscripts repeated them here. The earliest text of verse 1 is the shorter, absolute declaration: there is no condemnation for those in Christ Jesus.",
  },
  {
    ref: "1jn.5.7",
    text: "The \u201cthree heavenly witnesses\u201d (the Father, the Word, and the Holy Spirit) are a late addition, famous as the Comma Johanneum. They are missing from the Greek manuscript tradition until the late middle ages. The undisputed text speaks of three witnesses that agree: the Spirit, the water, and the blood.",
  },
  {
    ref: "rev.22.19",
    text: "The King James warns against taking away from \u201cthe book of life.\u201d The better-supported reading is \u201cthe tree of life,\u201d matching verse 14. The warning itself is severe either way: do not edit the prophecy to suit yourself.",
  },
];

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
  "psa.23": [{ verse: 1, title: "The shepherd\u2019s psalm" }],
  "psa.51": [{ verse: 1, title: "A prayer after David\u2019s sin" }],
  "isa.53": [{ verse: 1, title: "The servant who bears iniquity" }],
  "mat.5": [
    { verse: 1, title: "The beatitudes" },
    { verse: 13, title: "Salt and light" },
    { verse: 17, title: "The law fulfilled" },
  ],
  "mat.6": [
    { verse: 1, title: "Secret righteousness" },
    { verse: 9, title: "The Lord\u2019s prayer" },
  ],
  "jhn.1": [
    { verse: 1, title: "The Word" },
    { verse: 6, title: "John\u2019s witness" },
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
  "heb.11": [{ verse: 1, title: "Faith\u2019s cloud of witnesses" }],
  "rev.21": [{ verse: 1, title: "A new heaven and a new earth" }],
};

const footnoteMap = new Map(FOOTNOTES.map((note) => [note.ref, note]));

export function footnoteFor(bookId: string, chapter: number, verse: number): Footnote | undefined {
  return footnoteMap.get(`${bookId}.${chapter}.${verse}`);
}

export function pericopesFor(bookId: string, chapter: number): Pericope[] {
  return PERICOPES[`${bookId}.${chapter}`] ?? [];
}
