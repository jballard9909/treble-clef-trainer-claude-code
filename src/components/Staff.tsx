import type { Note } from '../game/notes';
import { getLedgerLineYs, getStaffLineYs, noteToY } from '../game/staffGeometry';
import {
  NOTE_X,
  STAFF_LEFT_MARGIN,
  STAFF_RIGHT_MARGIN,
  STAFF_VIEWBOX_HEIGHT,
  STAFF_VIEWBOX_WIDTH,
} from '../game/constants';

interface StaffProps {
  note: Note;
}

const LEDGER_LINE_HALF_WIDTH = 16;

export function Staff({ note }: StaffProps) {
  const staffLineYs = getStaffLineYs();
  const ledgerLineYs = getLedgerLineYs(note);
  const noteY = noteToY(note);

  return (
    <svg
      viewBox={`0 0 ${STAFF_VIEWBOX_WIDTH} ${STAFF_VIEWBOX_HEIGHT}`}
      className="w-full max-w-md mx-auto"
      role="img"
      aria-label="Treble clef staff with a note to identify"
    >
      {staffLineYs.map((y) => (
        <line
          key={y}
          x1={STAFF_LEFT_MARGIN}
          y1={y}
          x2={STAFF_RIGHT_MARGIN}
          y2={y}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}

      <text
        x={STAFF_LEFT_MARGIN + 10}
        y={staffLineYs[0] + 8}
        fontSize={115}
        fontFamily="serif"
        style={{
          transformOrigin: `${STAFF_LEFT_MARGIN + 10}px ${staffLineYs[0]}px`,
          transform: 'scaleY(1.375)',
        }}
      >
        &#x1D11E;
      </text>

      {ledgerLineYs.map((y) => (
        <line
          key={y}
          x1={NOTE_X - LEDGER_LINE_HALF_WIDTH}
          y1={y}
          x2={NOTE_X + LEDGER_LINE_HALF_WIDTH}
          y2={y}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}

      <ellipse cx={NOTE_X} cy={noteY} rx={9} ry={7} fill="currentColor" />
    </svg>
  );
}
