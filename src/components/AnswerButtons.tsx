import { ANSWER_PITCHES, type AnswerPitch } from '../game/notes';

interface AnswerButtonsProps {
  onAnswer: (pitch: AnswerPitch) => void;
  disabled: boolean;
}

export function AnswerButtons({ onAnswer, disabled }: AnswerButtonsProps) {
  return (
    <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
      {ANSWER_PITCHES.map((pitch) => (
        <button
          key={pitch}
          type="button"
          disabled={disabled}
          onClick={() => onAnswer(pitch)}
          className="rounded-lg border border-slate-300 bg-white py-3 text-lg font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white"
        >
          {pitch}
        </button>
      ))}
    </div>
  );
}
