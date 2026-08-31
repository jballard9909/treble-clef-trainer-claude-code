import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { supabase } from '../lib/supabase';
import type { LeaderboardRow } from '../lib/database.types';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; rows: LeaderboardRow[] };

function accuracyPct(row: LeaderboardRow): number {
  if (row.accuracy != null) return row.accuracy;
  return row.total > 0 ? row.correct / row.total : 0;
}

// Final ranking per the spec: correct desc, then accuracy desc.
function rank(a: LeaderboardRow, b: LeaderboardRow): number {
  if (b.correct !== a.correct) return b.correct - a.correct;
  return accuracyPct(b) - accuracyPct(a);
}

export function LeaderboardPage() {
  const { user, loading: authLoading, signIn } = useAuth();
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    supabase
      .from('leaderboard')
      .select('*')
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setState({ status: 'error', message: error.message });
          return;
        }
        const rows = [...(data ?? [])].sort(rank);
        setState({ status: 'ready', rows });
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-bold text-slate-800">Leaderboard</h1>

      {authLoading && <p className="text-slate-500">Loading…</p>}

      {!authLoading && !user && (
        <div className="text-slate-600">
          <p className="mb-3">Sign in to see the leaderboard.</p>
          <button
            type="button"
            onClick={() => void signIn()}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {!authLoading && user && state.status === 'loading' && (
        <p className="text-slate-500">Loading…</p>
      )}

      {!authLoading && user && state.status === 'error' && (
        <p className="text-red-600">Couldn't load the leaderboard: {state.message}</p>
      )}

      {!authLoading && user && state.status === 'ready' && state.rows.length === 0 && (
        <p className="text-slate-500">No scores yet. Be the first!</p>
      )}

      {!authLoading && user && state.status === 'ready' && state.rows.length > 0 && (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 text-sm text-slate-500">
              <th className="py-2 pr-2 font-medium">#</th>
              <th className="py-2 pr-2 font-medium">Player</th>
              <th className="py-2 pr-2 text-right font-medium">Correct</th>
              <th className="py-2 text-right font-medium">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {state.rows.map((row, i) => (
              <tr key={row.user_id} className="border-b border-slate-100">
                <td className="py-2 pr-2 text-slate-500">{i + 1}</td>
                <td className="py-2 pr-2">
                  <div className="flex items-center gap-2">
                    {row.avatar_url && (
                      <img
                        src={row.avatar_url}
                        alt=""
                        className="h-7 w-7 rounded-full"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span className="text-slate-800">
                      {row.full_name ?? 'Anonymous'}
                    </span>
                  </div>
                </td>
                <td className="py-2 pr-2 text-right font-semibold text-slate-800">
                  {row.correct}
                </td>
                <td className="py-2 text-right text-slate-600">
                  {Math.round(accuracyPct(row) * 100)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
