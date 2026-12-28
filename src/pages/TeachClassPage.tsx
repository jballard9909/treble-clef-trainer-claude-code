import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useClasses } from '../classes/ClassContext';
import { RosterRow } from '../components/RosterRow';
import {
  cardClass,
  dangerButtonClass,
  errorClass,
  secondaryButtonClass,
} from '../components/styles';
import {
  deleteClass,
  deleteMemberScores,
  fetchMyClasses,
  fetchRoster,
  regenerateJoinCode,
  removeMember,
  teacherErrorMessage,
  updateMember,
  type RosterEntry,
  type TeacherClass,
} from '../lib/teacherClasses';

interface PageData {
  info: TeacherClass | null;
  roster: RosterEntry[];
}

async function fetchPage(classId: string): Promise<PageData> {
  const classes = await fetchMyClasses();
  const info = classes.find((c) => c.id === classId) ?? null;
  return { info, roster: info ? await fetchRoster(classId) : [] };
}

export function TeachClassPage() {
  const { classId = '' } = useParams();
  // Keyed so switching classes can't show the previous class's students.
  return <ClassManager key={classId} classId={classId} />;
}

function ClassManager({ classId }: { classId: string }) {
  const navigate = useNavigate();
  const { reload: reloadMemberships } = useClasses();
  const [data, setData] = useState<PageData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  /** Runs a change, then refreshes. Resolves true if everything worked. */
  async function run(change?: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await change?.();
      setData(await fetchPage(classId));
      // The teacher may also be playing in this class.
      if (change) void reloadMemberships();
      return true;
    } catch (err) {
      console.error('Class update failed', err);
      setError(teacherErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    fetchPage(classId).then(setData, (err: unknown) => {
      console.error('Failed to load class', err);
      setError(teacherErrorMessage(err));
    });
  }, [classId]);

  const errorBox = error && (
    <p role="alert" className={errorClass}>
      {error}
    </p>
  );

  if (!data?.info) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 text-lg text-amber-950">
        <Link to="/teach" className="font-bold underline">← My classes</Link>
        {errorBox}
        {data && <p>We couldn't find that class.</p>}
        {!data && !error && <p>Loading…</p>}
        {!data && error && (
          <button type="button" disabled={busy} onClick={() => void run()} className={secondaryButtonClass}>
            Try again
          </button>
        )}
      </div>
    );
  }

  const { info, roster } = data;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${info.joinCode}`);
      setCopied(true);
    } catch (err) {
      console.error('Copy failed', err);
      setError("We couldn't copy the link. Share the code instead.");
    }
  }

  function handleNewCode() {
    if (window.confirm('Get a new code? The old code and link will stop working. Students already in the class stay in it.')) {
      setCopied(false);
      void run(() => regenerateJoinCode(classId));
    }
  }

  async function handleDeleteClass() {
    if (!window.confirm(`Delete "${info.name}"? This also deletes its students and all their scores. It can't be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await deleteClass(classId);
      void reloadMemberships();
      await navigate('/teach');
    } catch (err) {
      console.error('Failed to delete class', err);
      setError(teacherErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 text-amber-950">
      <Link to="/teach" className="text-lg font-bold underline">← My classes</Link>
      <h1 className="break-words text-4xl font-black">{info.name}</h1>

      <section className={`${cardClass} text-center`} aria-label="Join code">
        <p className="text-xl font-bold">
          Go to <span className="break-all">{window.location.host}/join</span> and enter
        </p>
        <p className="my-3 font-mono text-5xl font-black tracking-widest sm:text-8xl">
          {info.joinCode}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => void copyLink()} className={secondaryButtonClass}>
            {copied ? 'Link copied!' : 'Copy join link'}
          </button>
          <button type="button" disabled={busy} onClick={handleNewCode} className={secondaryButtonClass}>
            New code
          </button>
        </div>
      </section>

      {errorBox}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-black">Students ({roster.length})</h2>
          <button type="button" disabled={busy} onClick={() => void run()} className={secondaryButtonClass}>
            Refresh
          </button>
        </div>
        {roster.length === 0 && (
          <p className="text-lg">No one has joined yet. Share the code above!</p>
        )}
        <ul className="space-y-3">
          {roster.map((entry) => (
            <RosterRow
              key={entry.memberId}
              entry={entry}
              busy={busy}
              onRename={(nickname) => run(() => updateMember(entry.memberId, { nickname }))}
              onToggleHidden={() =>
                void run(() => updateMember(entry.memberId, { nickname_hidden: !entry.hidden }))
              }
              onDeleteScores={() => {
                if (window.confirm(`Delete all of ${entry.nickname}'s scores in this class? It can't be undone.`)) {
                  void run(() => deleteMemberScores(classId, entry.userId));
                }
              }}
              onRemove={() => {
                if (window.confirm(`Remove ${entry.nickname} and delete their scores in this class? They can rejoin unless you also get a new code.`)) {
                  void run(() => removeMember(entry.memberId));
                }
              }}
            />
          ))}
        </ul>
      </section>

      <button type="button" disabled={busy} onClick={() => void handleDeleteClass()} className={dangerButtonClass}>
        Delete class
      </button>
    </div>
  );
}
