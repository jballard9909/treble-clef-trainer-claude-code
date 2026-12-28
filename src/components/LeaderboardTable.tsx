import { useEffect, useState } from 'react';
import { fetchLeaderboard } from '../lib/leaderboard';
import type { LeaderboardRow } from '../lib/models';
import { errorClass, secondaryButtonClass } from './styles';

const MEDALS = ['🥇', '🥈', '🥉'];

interface LeaderboardTableProps {
  /** null shows the global board. Give the component a key so changing it reloads. */
  classId: string | null;
  currentUserId: string;
}

export function LeaderboardTable({ classId, currentUserId }: LeaderboardTableProps) {
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard(classId).then(
      (data) => {
        if (!cancelled) setRows(data);
      },
      (err: unknown) => {
        console.error('Failed to load leaderboard', err);
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [classId, attempt]);

  if (failed) {
    return (
      <div role="alert" className={errorClass}>
        We couldn't load the leaderboard.{' '}
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
          className={secondaryButtonClass}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!rows) return <p className="text-center text-lg">Loading…</p>;
  if (rows.length === 0) {
    return <p className="text-center text-lg">No scores yet. Be the first!</p>;
  }

  return (
    <table className="w-full table-fixed text-left text-lg">
      <thead>
        <tr className="border-b-2 border-amber-400 text-sm sm:text-lg">
          <th scope="col" className="w-10 py-2 text-center sm:w-12">#</th>
          <th scope="col" className="px-2 py-2">Player</th>
          <th scope="col" className="w-14 py-2 text-right sm:w-20">Correct</th>
          <th scope="col" className="w-20 py-2 pr-2 text-right sm:w-28">Accuracy</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const isMe = row.user_id === currentUserId;
          return (
            <tr
              key={row.user_id}
              className={`border-b border-amber-300 ${isMe ? 'bg-amber-300' : ''}`}
            >
              <td className="py-3 text-center font-bold">
                {i < MEDALS.length ? (
                  <span role="img" aria-label={String(i + 1)} className="text-2xl">
                    {MEDALS[i]}
                  </span>
                ) : (
                  i + 1
                )}
              </td>
              <td className="break-words px-2 py-3">
                <span className="font-bold">{row.display_name}</span>{' '}
                {isMe && <span className="ml-1 font-black text-orange-800">You!</span>}
                {classId === null && <span className="block text-base">{row.class_name}</span>}
              </td>
              <td className="py-3 text-right text-xl font-black">{row.correct}</td>
              <td className="py-3 pr-2 text-right">
                {Math.round((row.accuracy ?? 0) * 100)}%
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
