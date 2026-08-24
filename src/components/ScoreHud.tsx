interface ScoreHudProps {
  correct: number;
  total: number;
  timeRemaining: number;
}

export function ScoreHud({ correct, total, timeRemaining }: ScoreHudProps) {
  return (
    <div className="flex justify-between max-w-md mx-auto text-slate-700">
      <span className="text-lg font-semibold">
        Score: {correct}/{total}
      </span>
      <span className="text-lg font-semibold">{timeRemaining}s</span>
    </div>
  );
}
