export type ResourceKind =
  | "bible"
  | "xrefs"
  | "dictionary"
  | "lexicon"
  | "interlinear"
  | "commentary"
  | "sermons";

export type PermissionRequest = {
  publisher: string;
  email: string;
  url: string;
};

export type CatalogItem = {
  id: string;
  kind: ResourceKind;
  title: string;
  blurb: string;
  sizeLabel: string;
  license: string;
  source: string;
  file?: string;
  recommended?: boolean;
  syncable: boolean;
  permission?: PermissionRequest;
};

export const CATALOG: CatalogItem[] = [
  {
    id: "kjv",
    kind: "bible",
    title: "King James Version",
    blurb: "The 1769 revision of the 1611 translation. Formal English, the classic study text.",
    sizeLabel: "4.2 MB",
    license: "Public domain",
    source: "Text via the thiagobodruk/bible collection",
    file: "/library/bibles/kjv.json",
    recommended: true,
    syncable: false,
  },
  {
    id: "asv",
    kind: "bible",
    title: "American Standard Version",
    blurb: "A 1901 revision that keeps the Lord as \u201cJehovah\u201d and stays close to the Hebrew and Greek.",
    sizeLabel: "4.2 MB",
    license: "Public domain",
    source: "Text via the thiagobodruk/bible collection",
    file: "/library/bibles/asv.json",
    syncable: false,
  },
  {
    id: "web",
    kind: "bible",
    title: "World English Bible",
    blurb: "A contemporary public-domain revision in modern English, useful beside the KJV.",
    sizeLabel: "4.2 MB",
    license: "Public domain",
    source: "Text via the thiagobodruk/bible collection",
    file: "/library/bibles/web.json",
    recommended: true,
    syncable: false,
  },
  {
    id: "xrefs",
    kind: "xrefs",
    title: "Cross-references",
    blurb: "The strongest links between verses, so a passage can be read with the rest of Scripture.",
    sizeLabel: "1.6 MB",
    license: "CC BY",
    source: "OpenBible.info, drawing on the public-domain Treasury of Scripture Knowledge",
    file: "/library/xrefs.json",
    recommended: true,
    syncable: true,
  },
  {
    id: "commentary",
    kind: "commentary",
    title: "Scriptorium Study Notes",
    blurb: "Original book introductions and close notes on Genesis, the Psalms, John, Romans, and other key passages.",
    sizeLabel: "120 KB",
    license: "Original notes, free to copy and adapt",
    source: "Written for Scriptorium",
    file: "/library/commentary.json",
    recommended: true,
    syncable: true,
  },
  {
    id: "interlinear",
    kind: "interlinear",
    title: "Open Interlinear",
    blurb: "Hebrew and Greek with transliteration, gloss, and Strong\u2019s numbers for selected passages.",
    sizeLabel: "40 KB",
    license: "Masoretic Hebrew and Koine wording are public domain; glosses are original",
    source: "Selected passages prepared for Scriptorium",
    file: "/library/interlinear.json",
    recommended: true,
    syncable: true,
  },
  {
    id: "lexicon",
    kind: "lexicon",
    title: "Concise Strong\u2019s Lexicon",
    blurb: "Greek and Hebrew lemmas keyed to Strong\u2019s numbers, with short public-domain glosses.",
    sizeLabel: "50 KB",
    license: "Numbering and core glosses from Strong\u2019s Concordance (public domain), condensed",
    source: "Strong\u2019s Concordance, condensed for Scriptorium",
    file: "/library/lexicon.json",
    recommended: true,
    syncable: true,
  },
  {
    id: "dictionary",
    kind: "dictionary",
    title: "Scriptorium Dictionary",
    blurb: "Short articles on biblical words. Click a word in the Bible while this is open and synced.",
    sizeLabel: "70 KB",
    license: "Original articles, free to copy and adapt",
    source: "Written for Scriptorium",
    file: "/library/dictionary.json",
    recommended: true,
    syncable: true,
  },
  {
    id: "sermons",
    kind: "sermons",
    title: "Scriptorium Homilies",
    blurb: "Three original expository sermons with passage links that open on the Bible pane.",
    sizeLabel: "30 KB",
    license: "Original sermons, free to copy and adapt",
    source: "Written for Scriptorium",
    file: "/library/sermons.json",
    syncable: true,
  },
  {
    id: "esv",
    kind: "bible",
    title: "English Standard Version",
    blurb: "A modern evangelical translation. The text is copyrighted and is not included.",
    sizeLabel: "Permission",
    license: "Copyright Crossway",
    source: "Not bundled",
    syncable: false,
    permission: {
      publisher: "Crossway",
      email: "permissions@crossway.org",
      url: "https://www.crossway.org/permissions/",
    },
  },
  {
    id: "niv",
    kind: "bible",
    title: "New International Version",
    blurb: "Widely used modern English. Redistribution needs a license from Biblica.",
    sizeLabel: "Permission",
    license: "Copyright Biblica",
    source: "Not bundled",
    syncable: false,
    permission: {
      publisher: "Biblica",
      email: "permissions@biblica.com",
      url: "https://www.biblica.com/permissions/",
    },
  },
  {
    id: "nasb",
    kind: "bible",
    title: "New American Standard Bible",
    blurb: "A formal modern translation. The Lockman Foundation handles permissions.",
    sizeLabel: "Permission",
    license: "Copyright Lockman Foundation",
    source: "Not bundled",
    syncable: false,
    permission: {
      publisher: "The Lockman Foundation",
      email: "permissions@lockman.org",
      url: "https://www.lockman.org/permission-to-quote/",
    },
  },
  {
    id: "nlt",
    kind: "bible",
    title: "New Living Translation",
    blurb: "A thought-for-thought translation published by Tyndale House.",
    sizeLabel: "Permission",
    license: "Copyright Tyndale House",
    source: "Not bundled",
    syncable: false,
    permission: {
      publisher: "Tyndale House",
      email: "permissions@tyndale.com",
      url: "https://www.tyndale.com/permissions",
    },
  },
];

export function catalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((item) => item.id === id);
}

export function isBibleItem(id: string): boolean {
  return catalogItem(id)?.kind === "bible" && !catalogItem(id)?.permission;
}

export function permissionMailto(item: CatalogItem): string {
  const permission = item.permission;
  if (!permission) return item.permission ? "" : "";
  const subject = `Permission request: ${item.title} in the Scriptorium study app`;
  const body = [
    `Hello ${permission.publisher} permissions team,`,
    "",
    `I am writing to request permission to include the ${item.title} in Scriptorium, a local-first Bible study application.`,
    "",
    "Scriptorium is for deep reading and for writing sermons, commentaries, and notes. Scripture the reader installs is stored on their own device. I would like to offer the text as an optional offline download.",
    "",
    "Please let me know whether a license is available, what it costs, and how the translation should be attributed. I am glad to follow your quotation and distribution terms.",
    "",
    `Official permissions page: ${permission.url}`,
    "",
    "Thank you,",
  ].join("\n");
  return `mailto:${permission.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
