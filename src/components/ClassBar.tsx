import { useClasses } from '../classes/ClassContext';

/** Shows which class scores go to, with a picker for players in several. */
export function ClassBar({ disabled }: { disabled: boolean }) {
  const { memberships, activeClass, loadFailed, setActiveClassId, reload } =
    useClasses();

  if (loadFailed) {
    return (
      <div role="alert" className="rounded-2xl bg-rose-100 px-4 py-3 text-center text-rose-950">
        We couldn't load your class, so scores won't reach the class board.{' '}
        <button
          type="button"
          onClick={() => void reload()}
          className="min-h-11 px-2 font-bold underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!activeClass) return null;

  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl bg-amber-200 px-4 py-2 text-lg font-bold text-amber-950">
      {memberships.length === 1 ? (
        <span>Playing for {activeClass.className}</span>
      ) : (
        <label className="flex min-w-0 items-center gap-2">
          <span className="shrink-0">Playing for</span>
          <select
            value={activeClass.classId}
            disabled={disabled}
            onChange={(e) => setActiveClassId(e.target.value)}
            className="min-h-11 min-w-0 rounded-xl border-2 border-amber-700 bg-white px-3"
          >
            {memberships.map((m) => (
              <option key={m.classId} value={m.classId}>
                {m.className}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
