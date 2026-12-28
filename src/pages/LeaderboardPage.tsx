import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useClasses } from '../classes/ClassContext';
import { LeaderboardTable } from '../components/LeaderboardTable';
import {
  errorClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/styles';
import { fetchMyClasses, type TeacherClass } from '../lib/teacherClasses';

type Tab = 'class' | 'everyone';

/** Classes a teacher owns; they can view these boards without joining. */
function useOwnedClasses(teacherId: string | null) {
  const [result, setResult] = useState<{
    teacherId: string;
    classes: TeacherClass[];
    failed: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!teacherId) return;
    let cancelled = false;
    fetchMyClasses().then(
      (classes) => {
        if (!cancelled) setResult({ teacherId, classes, failed: false });
      },
      (err: unknown) => {
        console.error('Failed to load owned classes', err);
        if (!cancelled) setResult({ teacherId, classes: [], failed: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [teacherId, attempt]);

  const current = teacherId && result?.teacherId === teacherId ? result : null;
  return {
    classes: current?.classes ?? [],
    loading: teacherId !== null && !current,
    failed: current?.failed ?? false,
    retry: () => setAttempt((n) => n + 1),
  };
}

export function LeaderboardPage() {
  const { user, isAnonymous } = useAuth();
  const { memberships, activeClass, loading, loadFailed, reload } = useClasses();
  const owned = useOwnedClasses(user && !isAnonymous ? user.id : null);

  const [tab, setTab] = useState<Tab>('class');
  const [pickedId, setPickedId] = useState<string | null>(null);

  // Joined classes first, then owned ones the teacher hasn't also joined.
  const options = [
    ...memberships.map((m) => ({ id: m.classId, name: m.className })),
    ...owned.classes.filter((c) => !memberships.some((m) => m.classId === c.id)),
  ];
  const shown =
    options.find((o) => o.id === pickedId) ??
    options.find((o) => o.id === activeClass?.classId) ??
    options[0];

  function renderBody() {
    if (loading || owned.loading) return <p className="text-center text-lg">Loading…</p>;

    if (loadFailed || owned.failed) {
      return (
        <div role="alert" className={errorClass}>
          We couldn't load your classes.{' '}
          <button
            type="button"
            onClick={() => {
              void reload();
              owned.retry();
            }}
            className={secondaryButtonClass}
          >
            Try again
          </button>
        </div>
      );
    }

    if (!user || !shown) {
      return (
        <div className="text-center text-lg">
          <p>Join a class to see the leaderboards!</p>
          <Link
            to="/join"
            className={`${primaryButtonClass} mt-4 inline-flex items-center`}
          >
            Join a class
          </Link>
          <p className="mt-4">
            Teacher?{' '}
            <Link to="/teach" className="font-bold underline">
              Create a class
            </Link>
          </p>
        </div>
      );
    }

    const boardId = tab === 'class' ? shown.id : null;
    return (
      <>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {(
            [
              ['class', 'My class'],
              ['everyone', 'Everyone'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`min-h-14 rounded-2xl border-2 border-orange-700 text-xl font-black ${
                tab === value
                  ? 'bg-orange-700 text-white'
                  : 'bg-white text-amber-950 hover:bg-amber-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'class' &&
          (options.length > 1 ? (
            <label className="mb-3 flex items-center justify-center gap-2 text-lg font-bold">
              Class
              <select
                value={shown.id}
                onChange={(e) => setPickedId(e.target.value)}
                className="min-h-11 min-w-0 rounded-xl border-2 border-amber-700 bg-white px-3"
              >
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <h2 className="mb-3 break-words text-center text-2xl font-black">{shown.name}</h2>
          ))}
        {tab === 'everyone' && (
          <h2 className="mb-3 text-center text-2xl font-black">Top 100 players</h2>
        )}

        <LeaderboardTable
          key={`${user.id}:${boardId}`}
          classId={boardId}
          currentUserId={user.id}
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-4 text-amber-950">
      <h1 className="mb-4 text-center text-4xl font-black">Leaderboard</h1>
      <div className="rounded-3xl bg-amber-100 p-3 shadow-lg sm:p-6">{renderBody()}</div>
    </div>
  );
}
