interface ResultModalProps {
  open: boolean;
  correct: number;
  total: number;
  bestScore: number;
  isNewHighScore: boolean;
  pending?: boolean;
  saveFailed?: boolean;
  onPlayAgain: () => void;
}

export function ResultModal({
  open,
  correct,
  total,
  bestScore,
  isNewHighScore,
  pending = false,
  saveFailed = false,
  onPlayAgain,
}: ResultModalProps) {
  if (!open) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-lg">
        {isNewHighScore && !pending && (
          <p className="mb-2 text-lg font-bold text-amber-500">
            New high score!
          </p>
        )}
        <h2 className="text-2xl font-bold text-slate-800">Time's up!</h2>
        <p className="mt-4 text-lg text-slate-700">
          Score: {correct}/{total}
        </p>
        <p className="text-slate-500">
          {pending ? 'All-time best: …' : `All-time best: ${bestScore}`}
        </p>
        {saveFailed && (
          <p className="mt-2 text-sm text-slate-400">
            Couldn't save to your account
          </p>
        )}
        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 rounded-lg bg-slate-800 px-6 py-3 text-lg font-semibold text-white hover:bg-slate-700"
        >
          Play again
        </button>
      </div>
    </div>
  );
}
