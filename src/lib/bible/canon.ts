export type Testament = "OT" | "NT" | "DC";

export type BookMeta = {
  id: string;
  name: string;
  short: string;
  testament: Testament;
  chapters: number;
  aliases: string[];
};

export const BOOKS: BookMeta[] = [
  { id: "gen", name: "Genesis", short: "Gen", testament: "OT", chapters: 50, aliases: ["genesis", "gen", "ge"] },
  { id: "exo", name: "Exodus", short: "Exod", testament: "OT", chapters: 40, aliases: ["exodus", "exod", "exo"] },
  { id: "lev", name: "Leviticus", short: "Lev", testament: "OT", chapters: 27, aliases: ["leviticus", "lev", "lv"] },
  { id: "num", name: "Numbers", short: "Num", testament: "OT", chapters: 36, aliases: ["numbers", "num", "nm"] },
  { id: "deu", name: "Deuteronomy", short: "Deut", testament: "OT", chapters: 34, aliases: ["deuteronomy", "deut", "dt"] },
  { id: "jos", name: "Joshua", short: "Josh", testament: "OT", chapters: 24, aliases: ["joshua", "josh", "jos"] },
  { id: "jdg", name: "Judges", short: "Judg", testament: "OT", chapters: 21, aliases: ["judges", "judg", "jdg"] },
  { id: "rut", name: "Ruth", short: "Ruth", testament: "OT", chapters: 4, aliases: ["ruth", "rut"] },
  { id: "1sa", name: "1 Samuel", short: "1 Sam", testament: "OT", chapters: 31, aliases: ["1 samuel", "1 sam", "1sam", "i samuel", "first samuel"] },
  { id: "2sa", name: "2 Samuel", short: "2 Sam", testament: "OT", chapters: 24, aliases: ["2 samuel", "2 sam", "2sam", "ii samuel", "second samuel"] },
  { id: "1ki", name: "1 Kings", short: "1 Kgs", testament: "OT", chapters: 22, aliases: ["1 kings", "1 kgs", "1kgs", "i kings", "first kings"] },
  { id: "2ki", name: "2 Kings", short: "2 Kgs", testament: "OT", chapters: 25, aliases: ["2 kings", "2 kgs", "2kgs", "ii kings", "second kings"] },
  { id: "1ch", name: "1 Chronicles", short: "1 Chr", testament: "OT", chapters: 29, aliases: ["1 chronicles", "1 chr", "1chr", "i chronicles"] },
  { id: "2ch", name: "2 Chronicles", short: "2 Chr", testament: "OT", chapters: 36, aliases: ["2 chronicles", "2 chr", "2chr", "ii chronicles"] },
  { id: "ezr", name: "Ezra", short: "Ezra", testament: "OT", chapters: 10, aliases: ["ezra", "ezr"] },
  { id: "neh", name: "Nehemiah", short: "Neh", testament: "OT", chapters: 13, aliases: ["nehemiah", "neh"] },
  { id: "est", name: "Esther", short: "Esth", testament: "OT", chapters: 10, aliases: ["esther", "esth", "est"] },
  { id: "job", name: "Job", short: "Job", testament: "OT", chapters: 42, aliases: ["job"] },
  { id: "psa", name: "Psalms", short: "Ps", testament: "OT", chapters: 150, aliases: ["psalms", "psalm", "psa", "ps"] },
  { id: "pro", name: "Proverbs", short: "Prov", testament: "OT", chapters: 31, aliases: ["proverbs", "prov", "pro"] },
  { id: "ecc", name: "Ecclesiastes", short: "Eccl", testament: "OT", chapters: 12, aliases: ["ecclesiastes", "eccl", "ecc"] },
  { id: "sng", name: "Song of Solomon", short: "Song", testament: "OT", chapters: 8, aliases: ["song of solomon", "song of songs", "canticles", "song", "sos"] },
  { id: "isa", name: "Isaiah", short: "Isa", testament: "OT", chapters: 66, aliases: ["isaiah", "isa"] },
  { id: "jer", name: "Jeremiah", short: "Jer", testament: "OT", chapters: 52, aliases: ["jeremiah", "jer"] },
  { id: "lam", name: "Lamentations", short: "Lam", testament: "OT", chapters: 5, aliases: ["lamentations", "lam"] },
  { id: "ezk", name: "Ezekiel", short: "Ezek", testament: "OT", chapters: 48, aliases: ["ezekiel", "ezek", "ezk"] },
  { id: "dan", name: "Daniel", short: "Dan", testament: "OT", chapters: 12, aliases: ["daniel", "dan"] },
  { id: "hos", name: "Hosea", short: "Hos", testament: "OT", chapters: 14, aliases: ["hosea", "hos"] },
  { id: "jol", name: "Joel", short: "Joel", testament: "OT", chapters: 3, aliases: ["joel", "jol"] },
  { id: "amo", name: "Amos", short: "Amos", testament: "OT", chapters: 9, aliases: ["amos", "amo"] },
  { id: "oba", name: "Obadiah", short: "Obad", testament: "OT", chapters: 1, aliases: ["obadiah", "obad", "oba"] },
  { id: "jon", name: "Jonah", short: "Jonah", testament: "OT", chapters: 4, aliases: ["jonah", "jon"] },
  { id: "mic", name: "Micah", short: "Mic", testament: "OT", chapters: 7, aliases: ["micah", "mic"] },
  { id: "nam", name: "Nahum", short: "Nah", testament: "OT", chapters: 3, aliases: ["nahum", "nah"] },
  { id: "hab", name: "Habakkuk", short: "Hab", testament: "OT", chapters: 3, aliases: ["habakkuk", "hab"] },
  { id: "zep", name: "Zephaniah", short: "Zeph", testament: "OT", chapters: 3, aliases: ["zephaniah", "zeph"] },
  { id: "hag", name: "Haggai", short: "Hag", testament: "OT", chapters: 2, aliases: ["haggai", "hag"] },
  { id: "zec", name: "Zechariah", short: "Zech", testament: "OT", chapters: 14, aliases: ["zechariah", "zech", "zec"] },
  { id: "mal", name: "Malachi", short: "Mal", testament: "OT", chapters: 4, aliases: ["malachi", "mal"] },
  { id: "tob", name: "Tobit", short: "Tob", testament: "DC", chapters: 14, aliases: ["tobit", "tob"] },
  { id: "jdt", name: "Judith", short: "Jdt", testament: "DC", chapters: 16, aliases: ["judith", "jdt"] },
  { id: "wis", name: "Wisdom", short: "Wis", testament: "DC", chapters: 19, aliases: ["wisdom", "wisdom of solomon", "wis"] },
  { id: "sir", name: "Sirach", short: "Sir", testament: "DC", chapters: 51, aliases: ["sirach", "ecclesiasticus", "sir"] },
  { id: "bar", name: "Baruch", short: "Bar", testament: "DC", chapters: 6, aliases: ["baruch"] },
  { id: "lje", name: "Letter of Jeremiah", short: "LJe", testament: "DC", chapters: 1, aliases: ["letter of jeremiah", "epistle of jeremiah"] },
  { id: "1es", name: "1 Esdras", short: "1 Esd", testament: "DC", chapters: 9, aliases: ["1 esdras", "1 esd"] },
  { id: "1ma", name: "1 Maccabees", short: "1 Macc", testament: "DC", chapters: 16, aliases: ["1 maccabees", "1 macc"] },
  { id: "2ma", name: "2 Maccabees", short: "2 Macc", testament: "DC", chapters: 15, aliases: ["2 maccabees", "2 macc"] },
  { id: "3ma", name: "3 Maccabees", short: "3 Macc", testament: "DC", chapters: 7, aliases: ["3 maccabees", "3 macc"] },
  { id: "4ma", name: "4 Maccabees", short: "4 Macc", testament: "DC", chapters: 18, aliases: ["4 maccabees", "4 macc"] },
  { id: "man", name: "Prayer of Manasseh", short: "Pr Man", testament: "DC", chapters: 1, aliases: ["prayer of manasseh", "manasseh"] },
  { id: "esg", name: "Greek Esther", short: "Gk Est", testament: "DC", chapters: 10, aliases: ["greek esther", "esther greek"] },
  { id: "ps2", name: "Psalm 151", short: "Ps 151", testament: "DC", chapters: 1, aliases: ["psalm 151"] },
  { id: "mat", name: "Matthew", short: "Matt", testament: "NT", chapters: 28, aliases: ["matthew", "matt", "mt"] },
  { id: "mrk", name: "Mark", short: "Mark", testament: "NT", chapters: 16, aliases: ["mark", "mrk", "mk"] },
  { id: "luk", name: "Luke", short: "Luke", testament: "NT", chapters: 24, aliases: ["luke", "luk", "lk"] },
  { id: "jhn", name: "John", short: "John", testament: "NT", chapters: 21, aliases: ["john", "joh", "jn"] },
  { id: "act", name: "Acts", short: "Acts", testament: "NT", chapters: 28, aliases: ["acts", "act"] },
  { id: "rom", name: "Romans", short: "Rom", testament: "NT", chapters: 16, aliases: ["romans", "rom"] },
  { id: "1co", name: "1 Corinthians", short: "1 Cor", testament: "NT", chapters: 16, aliases: ["1 corinthians", "1 cor", "1cor", "i corinthians", "first corinthians"] },
  { id: "2co", name: "2 Corinthians", short: "2 Cor", testament: "NT", chapters: 13, aliases: ["2 corinthians", "2 cor", "2cor", "ii corinthians", "second corinthians"] },
  { id: "gal", name: "Galatians", short: "Gal", testament: "NT", chapters: 6, aliases: ["galatians", "gal"] },
  { id: "eph", name: "Ephesians", short: "Eph", testament: "NT", chapters: 6, aliases: ["ephesians", "eph"] },
  { id: "php", name: "Philippians", short: "Phil", testament: "NT", chapters: 4, aliases: ["philippians", "phil", "php"] },
  { id: "col", name: "Colossians", short: "Col", testament: "NT", chapters: 4, aliases: ["colossians", "col"] },
  { id: "1th", name: "1 Thessalonians", short: "1 Thess", testament: "NT", chapters: 5, aliases: ["1 thessalonians", "1 thess", "1thess", "i thessalonians"] },
  { id: "2th", name: "2 Thessalonians", short: "2 Thess", testament: "NT", chapters: 3, aliases: ["2 thessalonians", "2 thess", "2thess", "ii thessalonians"] },
  { id: "1ti", name: "1 Timothy", short: "1 Tim", testament: "NT", chapters: 6, aliases: ["1 timothy", "1 tim", "1tim", "i timothy"] },
  { id: "2ti", name: "2 Timothy", short: "2 Tim", testament: "NT", chapters: 4, aliases: ["2 timothy", "2 tim", "2tim", "ii timothy"] },
  { id: "tit", name: "Titus", short: "Titus", testament: "NT", chapters: 3, aliases: ["titus", "tit"] },
  { id: "phm", name: "Philemon", short: "Phlm", testament: "NT", chapters: 1, aliases: ["philemon", "phlm", "phm"] },
  { id: "heb", name: "Hebrews", short: "Heb", testament: "NT", chapters: 13, aliases: ["hebrews", "heb"] },
  { id: "jas", name: "James", short: "Jas", testament: "NT", chapters: 5, aliases: ["james", "jas"] },
  { id: "1pe", name: "1 Peter", short: "1 Pet", testament: "NT", chapters: 5, aliases: ["1 peter", "1 pet", "1pet", "i peter"] },
  { id: "2pe", name: "2 Peter", short: "2 Pet", testament: "NT", chapters: 3, aliases: ["2 peter", "2 pet", "2pet", "ii peter"] },
  { id: "1jn", name: "1 John", short: "1 John", testament: "NT", chapters: 5, aliases: ["1 john", "1 jn", "1jn", "i john", "first john"] },
  { id: "2jn", name: "2 John", short: "2 John", testament: "NT", chapters: 1, aliases: ["2 john", "2 jn", "2jn", "ii john", "second john"] },
  { id: "3jn", name: "3 John", short: "3 John", testament: "NT", chapters: 1, aliases: ["3 john", "3 jn", "3jn", "iii john", "third john"] },
  { id: "jud", name: "Jude", short: "Jude", testament: "NT", chapters: 1, aliases: ["jude", "jud"] },
  { id: "rev", name: "Revelation", short: "Rev", testament: "NT", chapters: 22, aliases: ["revelation", "rev", "apocalypse"] },
];

export const BOOK_BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export function bookById(id: string): BookMeta | undefined {
  return BOOK_BY_ID.get(id);
}

export function chapterCount(bookId: string): number {
  return BOOK_BY_ID.get(bookId)?.chapters ?? 1;
}
