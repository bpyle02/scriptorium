export type ResourceKind = "bible" | "xrefs" | "lexicon" | "interlinear" | "commentary" | "standard";

export type PermissionRequest = {
  publisher: string;
  email: string;
  url: string;
};

export type CatalogItem = {
  id: string;
  kind: ResourceKind;
  title: string;
  abbr?: string;
  blurb: string;
  sizeLabel: string;
  license: string;
  source: string;
  file?: string;
  /** Downloaded from the open source when the reader installs it. */
  remote?: boolean;
  language: string;
  recommended?: boolean;
  syncable: boolean;
  permission?: PermissionRequest;
};

const hello = "Free Use Bible API (HelloAO), drawn from eBible and CrossWire public-domain modules";

const LANGUAGES: Record<string, string> = {
  luther: "German",
  segond: "French",
  ostervald: "French",
  darbyfr: "French",
  rv1909: "Spanish",
  synodal: "Russian",
  dutch: "Dutch",
  vulgate: "Latin",
  sblgnt: "Greek",
  tr: "Greek",
  byz: "Greek",
  tisch: "Greek",
  lxxgr: "Greek",
  tagnt: "Greek",
  tbesg: "Greek",
  lsj: "Greek",
  wlc: "Hebrew",
  salkinson: "Hebrew",
  tahot: "Hebrew",
  tbesh: "Hebrew",
};

export const CATALOG: CatalogItem[] = [
  bible("kjv", "King James Version", "KJV", "The 1769 revision of the 1611 translation.", "4.2 MB", "Text via the thiagobodruk/bible collection", "/library/bibles/kjv.json", true),
  bible("asv", "American Standard Version", "ASV", "The 1901 revision, close to the Hebrew and Greek.", "4.2 MB", "Text via the thiagobodruk/bible collection", "/library/bibles/asv.json"),
  bible("web", "World English Bible", "WEB", "A contemporary public-domain revision in modern English.", "4.2 MB", "Text via the thiagobodruk/bible collection", "/library/bibles/web.json", true),
  remoteBible("bsb", "Berean Standard Bible", "BSB", "A modern English translation. The Berean Bible text was dedicated to the public domain on April 30, 2023.", "6 MB"),
  remoteBible("ylt", "Young's Literal Translation", "YLT", "Robert Young’s 1862 rendering, kept close to Hebrew and Greek word order.", "6 MB"),
  remoteBible("darby", "Darby Translation", "DBY", "J. N. Darby’s public-domain English translation.", "6 MB"),
  remoteBible("geneva", "Geneva Bible (1599)", "GNV", "The English Bible of the Reformers, with the 1599 text.", "6 MB"),
  remoteBible("dra", "Douay-Rheims", "DRA", "The 1899 American edition of the Douay-Rheims, including the deuterocanon.", "6 MB"),
  remoteBible("webster", "Webster Bible", "WBT", "Noah Webster’s 1833 revision of the King James Version.", "6 MB"),
  remoteBible("jps", "JPS Tanakh (1917)", "JPS", "The 1917 Jewish Publication Society translation of the Hebrew Bible.", "4 MB"),
  remoteBible("leeser", "Leeser Tanakh", "Leeser", "Isaac Leeser’s 1853 English translation of the Hebrew Bible.", "4 MB"),
  remoteBible("brenton", "Brenton’s Septuagint", "LXX", "Sir Lancelot Brenton’s 1851 English translation of the Greek Old Testament.", "4 MB"),
  remoteBible("rv", "Revised Version", "RV", "The 1881–1885 British revision of the King James Version.", "6 MB"),
  remoteBible("tyndale", "Tyndale New Testament", "TNT", "William Tyndale’s New Testament, the wellspring of English Bibles.", "1 MB"),
  remoteBible("luther", "Lutherbibel (1912)", "LUTH", "The 1912 German Luther Bible.", "6 MB"),
  remoteBible("segond", "Louis Segond (1910)", "LSG", "The 1910 French Louis Segond Bible.", "6 MB"),
  remoteBible("ostervald", "Ostervald", "OST", "The French Ostervald Bible.", "6 MB"),
  remoteBible("darbyfr", "Bible Darby", "JND", "Darby’s French translation.", "6 MB"),
  remoteBible("rv1909", "Reina-Valera (1909)", "RVR09", "The 1909 Spanish Reina-Valera.", "6 MB"),
  remoteBible("synodal", "Russian Synodal", "SYN", "The 1876 Russian Synodal Bible.", "6 MB"),
  remoteBible("dutch", "Dutch Bible (1917)", "SV", "The 1917 Dutch Statenvertaling revision.", "6 MB"),
  remoteBible("vulgate", "Clementine Vulgate", "VUL", "The 1598 Clementine Latin Vulgate.", "5 MB"),
  remoteBible("sblgnt", "SBL Greek New Testament", "SBL", "The Society of Biblical Literature Greek New Testament, with its critical text.", "2 MB", "CC BY 4.0. Society of Biblical Literature.", "https://github.com/LogosBible/SBLGNT"),
  remoteBible("tr", "Textus Receptus", "TR", "The traditional Greek New Testament behind the King James Version.", "2 MB"),
  remoteBible("byz", "Byzantine Greek New Testament", "BYZ", "A Byzantine-priority Greek New Testament.", "2 MB"),
  remoteBible("tisch", "Tischendorf Greek New Testament", "TIS", "Constantin von Tischendorf’s Greek New Testament.", "2 MB"),
  remoteBible("lxxgr", "Greek Septuagint (Brenton)", "LXX", "The public-domain Greek Old Testament paired with Brenton’s edition. This is not the copyrighted Rahlfs text.", "4 MB"),
  remoteBible("wlc", "Westminster Leningrad Codex", "WLC", "The public-domain Hebrew text of the Leningrad Codex.", "4 MB"),
  remoteBible("salkinson", "Salkinson Hebrew New Testament", "SAL", "The 1886 Hebrew New Testament of Isaac Salkinson and C. D. Ginsburg.", "1 MB"),
  {
    id: "xrefs",
    kind: "xrefs",
    title: "Cross-references",
    blurb: "The strongest links between verses, drawn largely from the Treasury of Scripture Knowledge.",
    sizeLabel: "1.6 MB",
    license: "CC BY",
    source: "OpenBible.info",
    file: "/library/xrefs.json",
    recommended: true,
    syncable: true,
    language: "English",
  },
  note("jfb", "Jamieson–Fausset–Brown", "A concise commentary on the whole Protestant Bible (1871).", "12 MB", true),
  note("henry", "Matthew Henry", "Matthew Henry’s exposition. A large download.", "33 MB"),
  note("gill", "John Gill", "John Gill’s verse-by-verse exposition. A very large download.", "48 MB"),
  note("clarke", "Adam Clarke", "Adam Clarke’s commentary and critical notes.", "20 MB"),
  note("keil", "Keil and Delitzsch", "Keil and Delitzsch on the Old Testament.", "15 MB"),
  note("barnes", "Barnes’ Notes", "Albert Barnes on the New Testament.", "8 MB"),
  note("calvin", "Calvin’s Commentaries", "John Calvin’s commentaries, in the public-domain English translation.", "15 MB"),
  note("lightfoot", "John Lightfoot", "Lightfoot’s Hebrew and Talmudical exercitations on the Gospels.", "3 MB"),
  note("luthernotes", "Luther on selected passages", "Martin Luther’s comments on selected passages.", "4 MB"),
  note("peoples", "The People’s New Testament", "B. W. Johnson’s People’s New Testament.", "4 MB"),
  note("genevanotes", "Geneva Bible notes", "The marginal notes of the 1599 Geneva Bible.", "3 MB"),
  note("darbynotes", "Darby translation notes", "Notes that accompany Darby’s translation.", "2 MB"),
  note("scofield", "Scofield notes (1917)", "The 1917 edition of the Scofield reference notes. Later Scofield editions are not included.", "4 MB"),
  note("family", "Family Bible Notes", "The Family Bible notes published by the American Tract Society.", "3 MB"),
  note("burkitt", "Burkitt’s Expository Notes", "William Burkitt’s notes on the New Testament.", "4 MB"),
  note("abbott", "Abbott’s Illustrated New Testament", "Lyman Abbott’s illustrated notes on the New Testament.", "3 MB"),
  note("catena", "Catena Aurea", "Thomas Aquinas’s gospel catena, in a public-domain English translation.", "6 MB"),
  note("fourfold", "The Fourfold Gospel", "J. W. McGarvey’s harmony of the Gospels and notes on Acts.", "3 MB"),
  note("tyndalenotes", "Tyndale Open Study Notes", "Study notes released by Tyndale House under CC BY-SA 4.0. Not the New Living Translation.", "4 MB", false, "CC BY-SA 4.0"),
  line("tagnt", "Greek New Testament interlinear", "STEP Bible’s tagged Greek New Testament: Greek, transliteration, gloss, and Strong’s number. It follows the open passage. A large download.", "15 MB"),
  line("tahot", "Hebrew Old Testament interlinear", "STEP Bible’s tagged Hebrew Old Testament. A large download.", "40 MB"),
  lex("tbesg", "Brief Greek lexicon", "STEP Bible’s brief Greek lexicon, keyed to Strong’s numbers and based on Abbott-Smith.", "5 MB", true),
  lex("tbesh", "Brief Hebrew lexicon", "STEP Bible’s brief Hebrew lexicon, keyed to Strong’s numbers.", "4 MB"),
  lex("lsj", "Liddell–Scott–Jones", "STEP Bible’s formatted LSJ for biblical Greek. A large download.", "30 MB"),
  pack("creeds-ancient", "Ancient creeds", "The Apostles’, Nicene, and Athanasian Creeds, Chalcedon, and a few early rules of faith.", "40 KB", true),
  pack("westminster", "Westminster Standards", "The Westminster Confession and the Larger and Shorter Catechisms.", "200 KB"),
  pack("three-forms", "Three Forms of Unity", "The Belgic Confession, the Heidelberg Catechism, and the Canons of Dort.", "150 KB"),
  pack("baptist-standards", "Baptist standards", "The 1689 London Baptist Confession, Keach’s Catechism, and the Abstract of Principles.", "120 KB"),
  pack("reformation-confessions", "Reformation confessions", "Scots, both Helvetic confessions, Basel, the French Confession, Berne, and Zwingli’s articles.", "250 KB"),
  locked("esv", "English Standard Version", "A modern evangelical translation. The text is copyrighted and is not included.", "Copyright Crossway", "Crossway", "permissions@crossway.org", "https://www.crossway.org/permissions/"),
  locked("niv", "New International Version", "Widely used modern English. Redistribution needs a license from Biblica.", "Copyright Biblica", "Biblica", "permissions@biblica.com", "https://www.biblica.com/permissions/"),
  locked("nasb", "New American Standard Bible", "A formal modern translation. The Lockman Foundation handles permissions.", "Copyright Lockman Foundation", "The Lockman Foundation", "permissions@lockman.org", "https://www.lockman.org/permission-to-quote/"),
  locked("nlt", "New Living Translation", "A thought-for-thought translation published by Tyndale House.", "Copyright Tyndale House", "Tyndale House", "permissions@tyndale.com", "https://www.tyndale.com/permissions"),
  locked(
    "kingcomments",
    "KingComments",
    "Ger de Koning’s commentary on all 66 books, in English. The text is copyrighted and is not included. Dutch and German editions are on the same site.",
    "© Ger de Koning. All rights reserved.",
    "Ger de Koning",
    "feedback@kingcomments.com",
    "https://www.kingcomments.com/en",
    "commentary",
  ),
];

function spoken(id: string): string {
  return LANGUAGES[id] ?? "English";
}

function bible(id: string, title: string, abbr: string, blurb: string, sizeLabel: string, source: string, file: string, recommended = false): CatalogItem {
  return { id, kind: "bible", title, abbr, blurb, sizeLabel, license: "Public domain", source, file, language: spoken(id), recommended, syncable: false };
}

function remoteBible(id: string, title: string, abbr: string, blurb: string, sizeLabel: string, license = "Public domain", source = hello): CatalogItem {
  return { id, kind: "bible", title, abbr, blurb, sizeLabel, license, source, remote: true, language: spoken(id), syncable: false };
}

function note(id: string, title: string, blurb: string, sizeLabel: string, recommended = false, license = "Public domain"): CatalogItem {
  return { id, kind: "commentary", title, blurb, sizeLabel, license, source: hello, remote: true, language: "English", recommended, syncable: true };
}

function line(id: string, title: string, blurb: string, sizeLabel: string, recommended = false): CatalogItem {
  return { id, kind: "interlinear", title, blurb, sizeLabel, license: "CC BY 4.0", source: "STEP Bible / Tyndale House, Cambridge", remote: true, language: spoken(id), recommended, syncable: true };
}

function lex(id: string, title: string, blurb: string, sizeLabel: string, recommended = false): CatalogItem {
  return { id, kind: "lexicon", title, blurb, sizeLabel, license: "CC BY 4.0", source: "STEP Bible / Tyndale House, Cambridge", remote: true, language: spoken(id), recommended, syncable: true };
}

function pack(id: string, title: string, blurb: string, sizeLabel: string, recommended = false): CatalogItem {
  return { id, kind: "standard", title, blurb, sizeLabel, license: "Public domain", source: "https://github.com/NonlinearFruit/Creeds.json", remote: true, language: "English", recommended, syncable: false };
}

function locked(
  id: string,
  title: string,
  blurb: string,
  license: string,
  publisher: string,
  email: string,
  url: string,
  kind: ResourceKind = "bible",
): CatalogItem {
  return { id, kind, title, blurb, sizeLabel: "Permission", license, source: url, language: "English", syncable: false, permission: { publisher, email, url } };
}

export function catalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((item) => item.id === id);
}

export function isBibleItem(id: string): boolean {
  return catalogItem(id)?.kind === "bible" && !catalogItem(id)?.permission;
}

export function permissionMailto(item: CatalogItem): string {
  const permission = item.permission;
  if (!permission) return "";
  const subject = `Permission request: ${item.title} in the Scriptorium study app`;
  const body = [
    item.kind === "bible" ? `Hello ${permission.publisher} permissions team,` : `Hello ${permission.publisher},`,
    "",
    `I am writing to request permission to include the ${item.title} in Scriptorium, a local-first Bible study application.`,
    "",
    "Scriptorium is for deep reading and for writing sermons, commentaries, and notes. Scripture the reader installs is stored on their own device. I would like to offer the text as an optional offline download.",
    "",
    item.kind === "bible"
      ? "Please let me know whether a license is available, what it costs, and how the translation should be attributed. I am glad to follow your quotation and distribution terms."
      : "Please let me know whether I may store this work on the reader’s device for offline study, what conditions apply, and how you and the work should be attributed. I will not include the text until you say I may.",
    "",
    `Official permissions page: ${permission.url}`,
    "",
    "Thank you,",
  ].join("\n");
  return `mailto:${permission.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
