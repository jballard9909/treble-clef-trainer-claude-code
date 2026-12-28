import { useState } from 'react';
import type { FormEvent } from 'react';
import type { RosterEntry } from '../lib/teacherClasses';
import { dangerButtonClass, secondaryButtonClass, textInputClass } from './styles';

interface RosterRowProps {
  entry: RosterEntry;
  busy: boolean;
  /** Resolves true if the new name was saved. */
  onRename: (nickname: string) => Promise<boolean>;
  onToggleHidden: () => void;
  onDeleteScores: () => void;
  onRemove: () => void;
}

export function RosterRow({
  entry,
  busy,
  onRename,
  onToggleHidden,
  onDeleteScores,
  onRemove,
}: RosterRowProps) {
  const [draft, setDraft] = useState<string | null>(null);

  async function handleRename(e: FormEvent) {
    e.preventDefault();
    if (draft === null) return;
    if (await onRename(draft.trim())) setDraft(null);
  }

  return (
    <li className="rounded-2xl border-2 border-amber-400 bg-white p-4">
      {draft === null ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="min-w-0 break-words text-xl font-black">
            {entry.nickname}{' '}
            {entry.hidden && (
              <span className="ml-1 rounded-full bg-amber-200 px-2 py-0.5 text-sm font-bold">
                Hidden from players
              </span>
            )}
          </span>
          <span>
            {entry.bestCorrect === null
              ? 'No rounds yet'
              : `Best: ${entry.bestCorrect} · ${entry.roundsPlayed} ${entry.roundsPlayed === 1 ? 'round' : 'rounds'}`}
          </span>
        </div>
      ) : (
        <form onSubmit={(e) => void handleRename(e)} className="flex flex-wrap gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            required
            maxLength={20}
            autoComplete="off"
            aria-label={`New nickname for ${entry.nickname}`}
            className={`${textInputClass} flex-1 basis-48`}
          />
          <button type="submit" disabled={busy} className={secondaryButtonClass}>
            Save
          </button>
          <button type="button" onClick={() => setDraft(null)} className={secondaryButtonClass}>
            Cancel
          </button>
        </form>
      )}

      {draft === null && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => setDraft(entry.nickname)} className={secondaryButtonClass}>
            Rename
          </button>
          <button type="button" disabled={busy} onClick={onToggleHidden} className={secondaryButtonClass}>
            {entry.hidden ? 'Show name' : 'Hide name'}
          </button>
          <button
            type="button"
            disabled={busy || entry.roundsPlayed === 0}
            onClick={onDeleteScores}
            className={dangerButtonClass}
          >
            Delete scores
          </button>
          <button type="button" disabled={busy} onClick={onRemove} className={dangerButtonClass}>
            Remove
          </button>
        </div>
      )}
    </li>
  );
}
