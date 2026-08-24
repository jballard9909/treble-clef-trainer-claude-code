import { type Note, diatonicIndex } from './notes';

export const LINE_SPACING = 20; // px between adjacent staff lines
export const STEP = LINE_SPACING / 2; // px per diatonic (letter) step

// Bottom staff line = E4. Staff lines, low to high: E4, G4, B4, D5, F5.
const REFERENCE_NOTE: Note = { letter: 'E', octave: 4 };
const REFERENCE_Y = 190;

const BOTTOM_LINE_NOTE: Note = { letter: 'E', octave: 4 };
const TOP_LINE_NOTE: Note = { letter: 'F', octave: 5 };
const BOTTOM_LINE_INDEX = diatonicIndex(BOTTOM_LINE_NOTE);
const TOP_LINE_INDEX = diatonicIndex(TOP_LINE_NOTE);

export function noteToY(note: Note): number {
  const steps = diatonicIndex(note) - diatonicIndex(REFERENCE_NOTE);
  return REFERENCE_Y - steps * STEP;
}

function yFromIndex(index: number): number {
  const steps = index - diatonicIndex(REFERENCE_NOTE);
  return REFERENCE_Y - steps * STEP;
}

export function getStaffLineYs(): number[] {
  const ys: number[] = [];
  for (let idx = BOTTOM_LINE_INDEX; idx <= TOP_LINE_INDEX; idx += 2) {
    ys.push(yFromIndex(idx));
  }
  return ys;
}

/**
 * Standard notation rule: draw a ledger line at every line-position between
 * the staff and the note (inclusive of the note's own position if it sits on
 * a line), and none if the note only sits in the space just outside the staff.
 */
export function getLedgerLineYs(note: Note): number[] {
  const idx = diatonicIndex(note);
  const ys: number[] = [];
  if (idx < BOTTOM_LINE_INDEX) {
    for (let l = BOTTOM_LINE_INDEX - 2; l >= idx; l -= 2) ys.push(yFromIndex(l));
  } else if (idx > TOP_LINE_INDEX) {
    for (let l = TOP_LINE_INDEX + 2; l <= idx; l += 2) ys.push(yFromIndex(l));
  }
  return ys;
}
