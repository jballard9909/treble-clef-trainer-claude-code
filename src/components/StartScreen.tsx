interface StartScreenProps {
  onStart: () => void;
}

export function StartScreen({ onStart }: StartScreenProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-white/80">
      <button
        type="button"
        onClick={onStart}
        className="rounded-lg bg-slate-800 px-8 py-4 text-xl font-semibold text-white hover:bg-slate-700"
      >
        Start round
      </button>
    </div>
  );
}
