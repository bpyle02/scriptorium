export type OutlineNote = {
  kind: string;
  anchorBookId?: string;
  anchorChapter?: number;
  anchorVerse?: number | null;
  anchorVerseEnd?: number | null;
};

export type TemplateKind = "sermon" | "study";
export type BuiltinKey = "expository" | "small-group";
export type OutlineScope = "verse" | "passage" | "chapter";

export type NoteTemplate = {
  id: string;
  kind: TemplateKind;
  name: string;
  body: string;
  builtinKey: BuiltinKey | null;
  updatedAt: number;
};

export const EXPOSITORY_ID = "builtin-sermon-expository";
export const SMALL_GROUP_ID = "builtin-study-small-group";

/** Adapted from a classic expository sermon outline. */
export const EXPOSITORY_BODY = `# Title
### Series Name
### Passage
### Date
---
## Context
Explain the context of the passage
## The Big Idea
Explain what God is trying to teach or show through the passage
### Introduction
Say what you're going to say
### Section 1:
 - What it says:
 - What it meant then:
 - What it means now:
### Section 2:
 - What it says:
 - What it meant then:
 - What it means now:
### Section 3:
 - What it says:
 - What it meant then:
 - What it means now:
### Conclusion
Say what you said
`;

/** Adapted from Cru's small-group lesson template. */
export const SMALL_GROUP_BODY = `# Passage:
## Learning Objectives
 - What do I want my group members to understand and believe?
 - What do I want them to experience?
 - How do I want them to respond to Jesus?
## Launch Question
 - Ask a question that will cultivate interest in your study by raising a problem or issue that your passage from the Bible addresses
## Exploration Questions
### Survey the Big Picture
 - When and why was it written?
 - What happens in the passage before and after this one?
 - In what part of God's story does it take place?
### Explore the Passage
 - Section 1
   - Observation Questions (What does it say?)
   - Interpretation Questions (What does it mean?)
   - Significance Questions (Why does it matter?)
 - Section 2
   - Observation Questions (What does it say?)
   - Interpretation Questions (What does it mean?)
   - Significance Questions (Why does it matter?)
 - Section 3
   - Observation Questions (What does it say?)
   - Interpretation Questions (What does it mean?)
   - Significance Questions (Why does it matter?)
### The Big Idea
 - Ask a question to help them catch the main point of the passage
## Application Questions
 - What would it look like to practically live out this passage?
 - How does this passage reveal our need for God?
 - What aspect of God's grace do you need to believe in order to reflect and enjoy God's glory?
`;

export const BLANK_TEMPLATE_BODY = `# Title
### Passage
### Date

## Notes
`;

export function builtinTemplates(now = 0): NoteTemplate[] {
  return [
    {
      id: EXPOSITORY_ID,
      kind: "sermon",
      name: "Expository sermon",
      body: EXPOSITORY_BODY,
      builtinKey: "expository",
      updatedAt: now,
    },
    {
      id: SMALL_GROUP_ID,
      kind: "study",
      name: "Small group study",
      body: SMALL_GROUP_BODY,
      builtinKey: "small-group",
      updatedAt: now,
    },
  ];
}

function isTemplate(value: unknown): value is NoteTemplate {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<NoteTemplate>;
  return (
    typeof record.id === "string" &&
    (record.kind === "sermon" || record.kind === "study") &&
    typeof record.name === "string" &&
    typeof record.body === "string" &&
    (record.builtinKey === null || record.builtinKey === "expository" || record.builtinKey === "small-group")
  );
}

/** Keep edited copies, and put back a built-in outline if it was removed. */
export function mergeTemplates(stored: unknown): NoteTemplate[] {
  const list = Array.isArray(stored) ? stored.filter(isTemplate) : [];
  const present = new Set(list.map((item) => item.builtinKey).filter((key): key is BuiltinKey => Boolean(key)));
  const missing = builtinTemplates(0).filter((item) => item.builtinKey && !present.has(item.builtinKey));
  return [...list, ...missing];
}

export function fillTemplate(body: string, passage: string, date: string): string {
  return body.replace(/^(#{1,6}\s*)(Passage|Date)(\s*:)?[ \t]*[^\n]*/gim, (_full, hashes: string, word: string, colon?: string) => {
    const value = /^date$/i.test(word) ? date : passage;
    return `${hashes}${word}${colon || ":"} ${value}`;
  });
}

export function outlineAnchor(scope: OutlineScope, verseStart: number, verseEnd: number): { verse: number | null; verseEnd: number | null } {
  if (scope === "chapter") return { verse: null, verseEnd: null };
  const start = Math.max(1, verseStart || 1);
  if (scope === "verse") return { verse: start, verseEnd: null };
  const end = Math.max(start, verseEnd || start);
  if (end === start) return { verse: start, verseEnd: null };
  return { verse: start, verseEnd: end };
}

export function sameOutline(
  note: OutlineNote,
  kind: string,
  bookId: string,
  chapter: number,
  verse: number | null,
  verseEnd: number | null,
): boolean {
  if (note.kind !== kind || note.anchorBookId !== bookId) return false;
  if ((note.anchorChapter ?? 0) !== chapter) return false;
  const noteVerse = note.anchorVerse ?? null;
  const noteEnd = note.anchorVerseEnd && noteVerse && note.anchorVerseEnd > noteVerse ? note.anchorVerseEnd : null;
  return noteVerse === verse && noteEnd === verseEnd;
}
