export type NaturalLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export interface Note {
  letter: NaturalLetter;
  octave: number; // scientific pitch notation, middle C = C4
}

export type AnswerPitch =
  | 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';

export const ANSWER_PITCHES: AnswerPitch[] = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
];

const LETTER_STEP: Record<NaturalLetter, number> = {
  C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6,
};

const NATURAL_LETTERS = Object.keys(LETTER_STEP) as NaturalLetter[];

/** The natural note for a keyboard key (either case), or null if it isn't one. */
export function toNaturalLetter(key: string): NaturalLetter | null {
  const upper = key.toUpperCase();
  return NATURAL_LETTERS.find((letter) => letter === upper) ?? null;
}

export function diatonicIndex(note: Note): number {
  return note.octave * 7 + LETTER_STEP[note.letter];
}

export function notesEqual(a: Note, b: Note): boolean {
  return a.letter === b.letter && a.octave === b.octave;
}

const MIN_NOTE: Note = { letter: 'A', octave: 3 };
const MAX_NOTE: Note = { letter: 'C', octave: 6 };
const MIN_INDEX = diatonicIndex(MIN_NOTE);
const MAX_INDEX = diatonicIndex(MAX_NOTE);

export function getNotesInRange(): Note[] {
  const notes: Note[] = [];
  for (let octave = MIN_NOTE.octave; octave <= MAX_NOTE.octave; octave++) {
    for (const letter of NATURAL_LETTERS) {
      const note = { letter, octave };
      const idx = diatonicIndex(note);
      if (idx >= MIN_INDEX && idx <= MAX_INDEX) notes.push(note);
    }
  }
  return notes;
}

const NOTES_IN_RANGE = getNotesInRange();

export function getRandomNote(exclude?: Note): Note {
  const pool = exclude
    ? NOTES_IN_RANGE.filter((n) => !notesEqual(n, exclude))
    : NOTES_IN_RANGE;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function isCorrectAnswer(pressed: AnswerPitch, current: Note): boolean {
  return pressed === current.letter;
}
